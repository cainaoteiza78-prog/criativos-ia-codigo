"use client";
// Estado da plataforma (no navegador). Produção real: /api/producao (fila no PC + Modal). Roteiros: /api/roteiros.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AUTORIZACOES, COPYS_60, COPYS_EXEMPLO, CRIATIVOS, FUNIS, HOOKS, CORPOS, CTAS, JOBS, NAO_FAZER, PERFIS, PRODUCAO, ROTEIROS, ROTEIROS_L10, ROTEIROS_L9, TIPOS_COPY, anuncioRascunho, segundosFala } from "./mock";
import type { Anuncio, Autorizacao, Criativo, Funil, Job, Metricas, NaoFazer, Perfil, Permissao, Roteiro } from "./types";
export type RoteiroBruto = { tipo: string; icp: string; ativo: string; pergunta: string | null; falas: string[] };
export type StatusFila = { id: string; estado: string; etapa: string; erro?: string | null; aviso?: string | null; video?: string; duracao?: number; partes?: number; partes_ok?: number; log?: string; bases?: string[] };
const api = (url: string, metodo: string, body?: unknown) => fetch(url, { method: metodo, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }));
/** Jobs da esteira -> fila real do PC. */
const mandarParaFila = (jobs: Job[], roteiros: Roteiro[]) => api("/api/producao", "POST", { jobs: jobs.map((j) => {
  const r = roteiros.find((x) => x.id === j.roteiroId);
  return { id: j.id, nome: j.nome, custo: j.custo_usd, formato_edicao: j.formato, pergunta: r?.pergunta, falas: r?.falas?.length ? r.falas : [r?.gancho ?? "", r?.corpo ?? "", r?.cta ?? ""].filter(Boolean) };
}) });

const agora = () => new Date().toISOString().slice(0, 16).replace("T", " ");
const uid = () => Math.random().toString(36).slice(2, 9);
const ETAPAS: Job["etapa"][] = ["voz", "base", "lipsync", "edicao", "pronto"];
// US$ por minuto medidos em 30/11–01/12 (kb/producao.md): voz ~0,10/min (Modal L4), lipsync ~0,85/min (Modal A10G)
export const CUSTO = { roteiro: 0.10, vozMin: PRODUCAO.usPorMin.voz, lipsyncMin: PRODUCAO.usPorMin.lipsync, segPadrao: 0.02 };
/** Custo de voz + lipsync de 1 criativo, pela duração estimada da fala. */
export const custoCriativo = (r?: Pick<Roteiro, "falas" | "gancho" | "corpo" | "cta">) =>
  +(((r ? segundosFala(r.falas ?? [r.gancho, r.corpo, r.cta]) : CUSTO.segPadrao) / 60) * (CUSTO.vozMin + CUSTO.lipsyncMin)).toFixed(2);
export const juntarFalas = (falas: string[]) => falas.map((f) => f.trim()).filter(Boolean).join("| ") + "|";
export const separarFalas = (copy: string) => copy.split("|").map((f) => f.trim()).filter(Boolean);

type Config = { links: Record<string, string>; tetoMes: number; padraoNome: string };
type S = {
  usuarioId: string; perfis: Perfil[]; criativos: Criativo[]; roteiros: Roteiro[]; jobs: Job[]; autorizacoes: Autorizacao[];
  naoFazer: NaoFazer[]; pastasExtra: string[]; gastoMes: number; config: Config; toast?: string;
  // ações
  avisar: (t?: string) => void;
  trocarUsuario: (id: string) => void;
  salvarPerfil: (p: Perfil) => void;
  editarRoteiro: (id: string, patch: Partial<Roteiro>) => void;
  aprovarRoteiros: (ids: string[]) => void;
  reprovarRoteiro: (id: string, motivo?: string) => void;
  reprovarRoteiros: (ids: string[], motivo?: string) => void;
  apagarRoteiros: (ids: string[]) => void;
  importados: string[];
  importarRoteiros: (rs: (RoteiroBruto & { chave: string; leva?: string; funil?: string })[]) => void;
  sincronizarProducao: (itens: StatusFila[]) => void;
  apagarJobs: (ids: string[]) => Promise<void>;
  pedirLote: (p: { funil: Funil; icp: string; leva: string; n: number; origem: Roteiro["origem"]; formatos_edicao: string[]; formatos_gravacao: string[]; tipos: string[] }) => void;
  enviarFrankenstein: (pares: { hook: string; corpo: string }[], funil: Funil, leva: string) => void;
  autorizar: (id: string, ok: boolean) => void;
  avancarJob: (id: string) => void;
  refazerJob: (id: string) => void;
  editarAnuncio: (id: string, a: Anuncio) => void;
  editarCriativo: (id: string, patch: Partial<Criativo>) => void;
  aprovarVideo: (id: string) => void;
  reprovarVideo: (id: string, motivos: string[], trecho: string, obs: string) => void;
  subiuNoMeta: (id: string) => void;
  salvarMetricas: (id: string, m: Metricas) => void;
  marcarResultado: (id: string, validou: boolean) => void;
  gerarVariacoes: (id: string, tipos: string[]) => void;
  criarPasta: (p: string) => void;
  renomearPasta: (de: string, para: string) => void;
  mover: (ids: string[], pasta: string) => void;
  lixeira: (id: string, on: boolean) => void;
  salvarConfig: (c: Partial<Config>) => void;
  resetar: () => void;
};

const inicial = () => ({
  usuarioId: "p1", perfis: PERFIS.slice(0, 1), criativos: CRIATIVOS.filter((c) => !c.demo), roteiros: [...ROTEIROS_L10, ...ROTEIROS_L9], jobs: [] as Job[], autorizacoes: [] as Autorizacao[],
  naoFazer: [] as NaoFazer[], pastasExtra: [] as string[], gastoMes: 0, importados: [] as string[],
  config: { links: Object.fromEntries(FUNIS.map((f) => [f.id, f.link])), tetoMes: 30, padraoNome: "[FUNIL][Lxx]Vyy FORMATO" },
});

const hist = (c: Criativo, quem: string, o_que: string): Criativo => ({ ...c, historico: [...(c.historico ?? []), { quando: agora(), quem, o_que }] });
const pastaStatus = (c: Criativo, st: string) => `${c.funil}/${c.leva}/${st}`;

export const useApp = create<S>()(persist((set, get) => {
  const eu = () => get().perfis.find((p) => p.id === get().usuarioId)?.nome ?? "?";
  const novoRoteiro = (funil: Funil, leva: string, i: number, hookId: string, corpoId: string, origem: Roteiro["origem"], pai?: string): Roteiro => {
    const h = HOOKS.find((x) => x.id === hookId)!, c = CORPOS.find((x) => x.id === corpoId)!;
    const cta = CTAS.find((x) => x.funil.includes(funil)) ?? CTAS[0];
    const codigo = `[${funil}][${leva}]R${String(i).padStart(2, "0")}`;
    return { id: uid(), codigo, leva, funil, icp: h.icp, origem, pai, hookId, corpoId, ctaId: cta.id, ativo: h.ativo_que_filtra, pergunta: h.pergunta_caixinha,
      gancho: h.fala, corpo: c.fala, cta: cta.fala, formatos_gravacao: [h.formato_gravacao],
      tipo: h.formato_gravacao === "caixa" ? "caixa" : "direta", falas: [h.fala, c.fala, cta.fala],
      formatos_edicao: h.formato_gravacao === "caixa" ? ["CAIXA", "TELA DIVIDIDA"] : ["DIRETO", "TELA DIVIDIDA"],
      anuncio: anuncioRascunho(funil, codigo, h.fala, c.fala), status: "aguardando", criadoEm: agora() };
  };
  const deBruto = (b: RoteiroBruto, funil: Funil, leva: string, i: number, origem: Roteiro["origem"] = "novo"): Roteiro => {
    const t = TIPOS_COPY.find((x) => x.id === b.tipo) ?? TIPOS_COPY[1], n = b.falas.length;
    const codigo = `[${funil}][${leva}]R${String(i).padStart(2, "0")}`;
    return { id: uid(), codigo, leva, funil, icp: b.icp, origem, ctaId: "CTA-WEB", ativo: b.ativo, pergunta: b.pergunta ?? undefined, tipo: t.id, falas: b.falas,
      gancho: b.falas[0], corpo: b.falas.slice(1, n - 1).join(" "), cta: b.falas[n - 1], formatos_gravacao: [t.gravacao], formatos_edicao: [t.edicao],
      anuncio: anuncioRascunho(funil, codigo, b.falas[0], b.falas.slice(1, n - 1).join(" ")), status: "aguardando", criadoEm: agora() };
  };
  const proxNum = (funil: string, leva: string) => get().roteiros.filter((r) => r.funil === funil && r.leva === leva).length + 1;
  return {
    ...inicial(),
    avisar: (t) => set({ toast: t }),
    trocarUsuario: (id) => set({ usuarioId: id }),
    salvarPerfil: (p) => set((s) => ({ perfis: s.perfis.some((x) => x.id === p.id) ? s.perfis.map((x) => (x.id === p.id ? p : x)) : [...s.perfis, p] })),
    editarRoteiro: (id, patch) => set((s) => ({ roteiros: s.roteiros.map((r) => {
      if (r.id !== id) return r;
      const f = patch.falas;
      return f?.length ? { ...r, ...patch, gancho: f[0], corpo: f.slice(1, -1).join(" "), cta: f.length > 1 ? f[f.length - 1] : "" } : { ...r, ...patch };
    }) })),
    aprovarRoteiros: (ids) => set((s) => {
      const novos: Job[] = []; const auts: Autorizacao[] = [];
      const roteiros = s.roteiros.map((r) => {
        if (!ids.includes(r.id) || r.status !== "aguardando") return r;
        for (const f of r.formatos_edicao) novos.push({ id: uid(), nome: `${r.codigo.replace(/R(\d+)$/, "V$1")} ${f}`, roteiroId: r.id, formato: f, cta: r.ctaId,
          etapa: "voz", estado: "aguardando_autorizacao", custo_usd: custoCriativo(r), lote: r.leva });
        return { ...r, status: "aprovado" as const };
      });
      if (novos.length) auts.push({ id: uid(), lote: novos[0].lote, descricao: `Voz e lipsync simulados para ${novos.length} criativos`,
        custo_usd: +novos.reduce((t, j) => t + j.custo_usd, 0).toFixed(2), itens: novos.length, estado: "pendente", quando: agora() });
      return { roteiros, jobs: [...s.jobs, ...novos], autorizacoes: [...s.autorizacoes, ...auts], toast: `${ids.length} roteiro(s) aprovado(s) → ${novos.length} criativos na esteira simulada` };
    }),
    reprovarRoteiro: (id, motivo) => set((s) => ({ roteiros: s.roteiros.map((r) => (r.id === id ? { ...r, status: "reprovado", motivo } : r)), toast: "Roteiro descartado" })),
    reprovarRoteiros: (ids, motivo) => set((s) => ({ roteiros: s.roteiros.map((r) => (ids.includes(r.id) && r.status === "aguardando" ? { ...r, status: "reprovado", motivo } : r)), toast: `${ids.length} roteiro(s) reprovado(s)` })),
    apagarRoteiros: (ids) => set((s) => ({ roteiros: s.roteiros.filter((r) => !ids.includes(r.id)), toast: `${ids.length} roteiro(s) apagado(s)` })),
    importarRoteiros: (rs) => set((s) => {
      const novos = rs.filter((r) => !s.importados.includes(r.chave)); if (!novos.length) return {};
      const roteiros = [...s.roteiros];
      for (const r of novos) { const f = (r.funil as Funil) ?? "WEB", l = r.leva ?? "L11"; roteiros.push(deBruto(r, f, l, roteiros.filter((x) => x.funil === f && x.leva === l).length + 1)); }
      return { roteiros, importados: [...s.importados, ...novos.map((r) => r.chave)], toast: `${novos.length} roteiro(s) novo(s) do Claude Code em Roteiros` };
    }),
    sincronizarProducao: (itens) => set((s) => {
      const novos: Criativo[] = [];
      const jobs = s.jobs.map((j) => {
        const st = itens.find((x) => x.id === j.id); if (!st) return j;
        const etapa = (["voz", "lipsync", "edicao", "pronto"].includes(st.etapa) ? st.etapa : "voz") as Job["etapa"];
        const estado = (st.estado === "ok" ? "ok" : st.estado === "erro" ? "erro" : st.estado === "rodando" ? "rodando" : "fila") as Job["estado"];
        const progresso = etapa === "voz" ? 10 : etapa === "lipsync" ? 30 + Math.round(((st.partes_ok ?? 0) / Math.max(1, st.partes ?? 3)) * 50) : etapa === "edicao" ? 88 : 100;
        if (estado === "ok" && st.video && !s.criativos.some((c) => c.id === `cr-${j.id}`)) {
          const r = s.roteiros.find((x) => x.id === j.roteiroId); const [fun, lev] = (j.nome.match(/\[(\w+)\]\[(L\d+)\]/) ?? ["", "WEB", j.lote]).slice(1);
          novos.push({ id: `cr-${j.id}`, nome: j.nome, codigo: j.nome.split(" ")[0], funil: fun as Funil, leva: lev, status: "revisao", formato_gravacao: r?.formatos_gravacao[0] ?? "direto",
            formato_edicao: j.formato, duracao_s: Math.round(st.duracao ?? 0), transcricao: r ? (r.falas ?? [r.gancho, r.corpo, r.cta]).join(" ") : "", origem: r?.origem === "variacao" ? "variacao" : r?.origem === "frankenstein" ? "frankenstein" : "novo",
            pai: r?.pai, pasta: `${fun}/${lev}/Em revisão`, roteiroId: j.roteiroId, cta: j.cta, midia: `api:${st.video}`, base: st.bases?.join(","), edicao_obs: st.aviso ?? undefined,
            anuncio: r?.anuncio ? { ...r.anuncio, link: r.anuncio.link.replace(/utm_content=[^&]+/, `utm_content=${encodeURIComponent(j.nome.split(" ")[0])}`) } : undefined,
            historico: [{ quando: agora(), quem: "Esteira", o_que: st.aviso ? `Pronto, com aviso: ${st.aviso}` : "Voz, lipsync e edição concluídos; conferência OK" }] });
        }
        return { ...j, etapa, estado, progresso, erro: st.erro ?? undefined, aviso: st.aviso ?? undefined, log: st.log };
      });
      const mudou = JSON.stringify(jobs) !== JSON.stringify(s.jobs) || novos.length;
      return mudou ? { jobs, criativos: [...s.criativos, ...novos], toast: novos.length ? `${novos.length} criativo(s) pronto(s) em Revisão` : s.toast } : {};
    }),
    apagarJobs: async (ids) => {
      const presos: string[] = [];
      for (const id of ids) { const r = await api(`/api/producao?id=${encodeURIComponent(id)}`, "DELETE"); if (!r.ok && r.d?.erro) presos.push(id); }
      set((s) => ({ jobs: s.jobs.filter((j) => !ids.includes(j.id) || presos.includes(j.id)),
        toast: presos.length ? `${presos.length} card(s) estão sendo gerados agora e não foram apagados` : `${ids.length} card(s) apagado(s)` }));
    },
    pedirLote: (p) => set((s) => ({
      autorizacoes: [...s.autorizacoes, { id: uid(), lote: `${p.funil}-${p.leva}`, descricao: `Gerar ${p.n} roteiros ${p.origem} · ICP-${p.icp} · ${p.funil} ${p.leva} + textos do anúncio`,
        custo_usd: +(p.n * CUSTO.roteiro).toFixed(2), itens: p.n, estado: "pendente", quando: agora(), ...{ params: p } } as Autorizacao],
      toast: "Pedido criado. Autorize o gasto no Início para gerar.",
    })),
    enviarFrankenstein: (pares, funil, leva) => set((s) => {
      const n0 = proxNum(funil, leva);
      const rs = pares.map((pr, i) => novoRoteiro(funil, leva, n0 + i, pr.hook, pr.corpo, "frankenstein"));
      return { roteiros: [...s.roteiros, ...rs], toast: `${rs.length} roteiro(s) enviados para aprovação` };
    }),
    autorizar: (id, ok) => {
      const s = get(); const a = s.autorizacoes.find((x) => x.id === id); if (!a) return;
      set({ autorizacoes: s.autorizacoes.map((x) => (x.id === id ? { ...x, estado: ok ? "autorizado" as const : "recusado" as const } : x)) });
      if (!ok) { set({ toast: "Gasto recusado" }); return; }
      const p = (a as Autorizacao & { params?: { funil: Funil; icp: string; leva: string; n: number; origem: Roteiro["origem"]; tipos?: string[] } }).params;
      if (p) { // roteiros com a Claude API (só depois deste Autorizar)
        set({ toast: `Gerando ${p.n} roteiros com a IA… (leva ~1–3 min)` });
        api("/api/roteiros", "POST", { ...p, naoFazer: get().naoFazer.map((n) => `${n.criativo} (${n.tipo ?? "?"}): ${n.motivos.join(", ")} — ${n.obs}${n.roteiro ? `\n  copy reprovada: ${n.roteiro.slice(0, 600)}` : ""}`) }).then(({ ok, d }) => {
          if (!ok) { set({ toast: d.erro ?? "Falhou ao gerar roteiros" }); return; }
          const n0 = proxNum(p.funil, p.leva);
          const rs = (d.roteiros as RoteiroBruto[]).map((b, i) => deBruto(b, p.funil, p.leva, n0 + i, p.origem));
          set((s2) => ({ roteiros: [...s2.roteiros, ...rs], gastoMes: +(s2.gastoMes + (d.custo ?? a.custo_usd)).toFixed(2), toast: `${rs.length} roteiros gerados (US$ ${(d.custo ?? 0).toFixed(2)})` }));
        });
        return;
      }
      if (process.env.NEXT_PUBLIC_SO_VISUALIZAR) { set({ autorizacoes: s.autorizacoes, toast: "Versão online: a produção só roda no PC do Cainã (localhost)." }); return; }
      const jobs = s.jobs.filter((j) => j.lote === a.lote && j.estado === "aguardando_autorizacao");
      set((s2) => ({ gastoMes: +(s2.gastoMes + a.custo_usd).toFixed(2), jobs: s2.jobs.map((j) => (jobs.some((x) => x.id === j.id) ? { ...j, estado: "fila" as const, progresso: 0 } : j)),
        toast: `Autorizado: US$ ${a.custo_usd.toFixed(2)} · ${jobs.length} criativo(s) na fila de produção` }));
      mandarParaFila(jobs, s.roteiros).then(({ ok, d }) => { if (!ok) set({ toast: d.erro ?? "Não consegui iniciar a fila de produção" }); });
    },
    avancarJob: (id) => set((s) => {
      let criativo: Criativo | undefined;
      const jobs = s.jobs.map((j) => {
        if (j.id !== id) return j;
        if (j.estado === "fila") return { ...j, estado: "rodando" as const, progresso: 10 };
        const k = ETAPAS.indexOf(j.etapa); const prox = ETAPAS[Math.min(k + 1, 4)];
        if (prox === "pronto") {
          const r = s.roteiros.find((x) => x.id === j.roteiroId); const [fun, lev] = j.nome.match(/\[(\w+)\]\[(L\d+)\]/)!.slice(1);
          criativo = { id: uid(), nome: j.nome, codigo: j.nome.split(" ")[0], funil: fun as Funil, leva: lev, status: "revisao", formato_gravacao: r?.formatos_gravacao[0] ?? "direto",
            formato_edicao: j.formato, duracao_s: 44, transcricao: r ? [r.gancho, r.corpo, r.cta].join(" ") : "", origem: r?.origem === "variacao" ? "variacao" : "frankenstein", pai: r?.pai,
            pasta: `${fun}/${lev}/Em revisão`, roteiroId: j.roteiroId, cta: j.cta, base: j.base, demo: true, midia: "demo",
            anuncio: r?.anuncio ? { ...r.anuncio, link: r.anuncio.link.replace(/utm_content=[^&]+/, `utm_content=${encodeURIComponent(j.nome.split(" ")[0])}`) } : undefined,
            historico: [{ quando: agora(), quem: "Esteira", o_que: "Edição concluída, aguardando revisão" }] };
        }
        return { ...j, etapa: prox, estado: prox === "pronto" ? "ok" as const : "rodando" as const, progresso: 15 };
      });
      return { jobs, criativos: criativo ? [...s.criativos, criativo] : s.criativos };
    }),
    refazerJob: (id) => {
      const s = get(); const j = s.jobs.find((x) => x.id === id); if (!j) return;
      set({ jobs: s.jobs.map((x) => (x.id === id ? { ...x, estado: "fila", erro: undefined, progresso: 0 } : x)), toast: "Recolocado na fila (continua de onde parou)" });
      mandarParaFila([j], s.roteiros);
    },
    editarAnuncio: (id, a) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? { ...c, anuncio: a } : c)) })),
    editarCriativo: (id, patch) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? hist({ ...c, ...patch }, eu(), "Editou: " + Object.keys(patch).join(", ")) : c)) })),
    aprovarVideo: (id) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? hist({ ...c, status: "aprovado", pasta: pastaStatus(c, "Prontos para subir"), anuncio: c.anuncio && { ...c.anuncio, aprovado: true } }, eu(), "Aprovou vídeo e anúncio") : c)), toast: "Aprovado → Biblioteca / Prontos para subir" })),
    reprovarVideo: (id, motivos, trecho, obs) => set((s) => {
      const c = s.criativos.find((x) => x.id === id)!;
      return { criativos: s.criativos.map((x) => (x.id === id ? hist({ ...x, status: "reprovado", pasta: "Arquivo/Reprovados" }, eu(), `Reprovou: ${motivos.join(", ")}`) : x)),
        naoFazer: [{ id: uid(), criativo: c.nome, motivos, trecho, obs, quando: agora(), midia: c.midia, roteiro: c.transcricao,
          tipo: s.roteiros.find((r) => r.id === c.roteiroId)?.tipo, bases: c.base ? c.base.split(",").filter(Boolean) : undefined }, ...s.naoFazer],
        toast: motivos.includes("Base ruim (cenário/luz)") && c.base ? "Reprovado → NÃO FAZER · essa(s) base(s) saem da rotação" : "Reprovado → virou exemplo em NÃO FAZER (os próximos roteiros e criativos levam isso em conta)" };
    }),
    subiuNoMeta: (id) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? hist({ ...c, status: "em_teste", pasta: pastaStatus(c, "Em teste") }, eu(), "Marcou como subido no Meta") : c)) })),
    salvarMetricas: (id, m) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? hist({ ...c, metricas: { ...m, atualizado: agora() } }, eu(), "Atualizou métricas") : c)), toast: "Métricas salvas" })),
    marcarResultado: (id, ok) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? hist({ ...c, status: ok ? "validado" : "nao_validou", pasta: pastaStatus(c, ok ? "Validados" : "Arquivo") }, eu(), ok ? "Marcou VALIDADO" : "Marcou não validou") : c)),
      toast: ok ? "Validado! Os blocos entram na base de conhecimento" : "Arquivado como não validou" })),
    gerarVariacoes: (id, tipos) => set((s) => {
      const c = s.criativos.find((x) => x.id === id)!; const n0 = proxNum(c.funil, c.leva);
      const fr = c.transcricao.split(/(?<=[.?!])\s/);
      const rs: Roteiro[] = tipos.map((t, i) => {
        const codigo = `[${c.funil}][${c.leva}]R${String(n0 + i).padStart(2, "0")}`;
        return { id: uid(), codigo, leva: c.leva, funil: c.funil, icp: "03", origem: "variacao", pai: c.codigo, ctaId: c.cta ?? "CTA-WEB",
          gancho: fr.slice(0, 2).join(" "), corpo: fr.slice(2, -2).join(" "), cta: fr.slice(-2).join(" "), formatos_gravacao: [c.formato_gravacao],
          formatos_edicao: t === "Outro formato de edição" ? ["TELA DIVIDIDA", "CAIXA"].filter((f) => f !== c.formato_edicao).slice(0, 1) : [c.formato_edicao],
          anuncio: anuncioRascunho(c.funil, codigo, fr.slice(0, 2).join(" "), fr.slice(2, 6).join(" ")), status: "aguardando", criadoEm: agora(), motivo: t };
      });
      return { roteiros: [...s.roteiros, ...rs], toast: `${rs.length} variação(ões) enviadas para Roteiros` };
    }),
    criarPasta: (p) => set((s) => ({ pastasExtra: [...new Set([...s.pastasExtra, p])] })),
    renomearPasta: (de, para) => set((s) => ({
      pastasExtra: s.pastasExtra.map((p) => (p === de || p.startsWith(de + "/") ? para + p.slice(de.length) : p)).concat(para),
      criativos: s.criativos.map((c) => (c.pasta === de || c.pasta.startsWith(de + "/") ? { ...c, pasta: para + c.pasta.slice(de.length) } : c)),
    })),
    mover: (ids, pasta) => set((s) => ({ criativos: s.criativos.map((c) => (ids.includes(c.id) ? hist({ ...c, pasta }, eu(), `Moveu para ${pasta}`) : c)), toast: `${ids.length} movido(s) para ${pasta}` })),
    lixeira: (id, on) => set((s) => ({ criativos: s.criativos.map((c) => (c.id === id ? { ...c, lixeira: on } : c)), toast: on ? "Enviado para a lixeira" : "Restaurado" })),
    salvarConfig: (c) => set((s) => ({ config: { ...s.config, ...c }, toast: "Configurações salvas" })),
    resetar: () => set({ ...inicial(), toast: "Plataforma zerada" }),
  };
}, { name: "criativos-portfolio-demo-v1" }));

export function usePode() {
  const { perfis, usuarioId } = useApp();
  const p = perfis.find((x) => x.id === usuarioId);
  return (perm: Permissao) => !!p?.ativo && p.permissoes.includes(perm);
}
/** Funis que o usuário atual pode ver (Config › Perfis). */
export function useVisivel() {
  const { perfis, usuarioId } = useApp();
  const p = perfis.find((x) => x.id === usuarioId);
  return (funil: string) => !p || p.funis === "todos" || (p.funis as string[]).includes(funil);
}
export const STATUS_LABEL: Record<Criativo["status"], string> = {
  producao: "Em produção", revisao: "Em revisão", aprovado: "Pronto p/ subir", em_teste: "Em teste", validado: "Validado", nao_validou: "Não validou", reprovado: "Reprovado",
};
