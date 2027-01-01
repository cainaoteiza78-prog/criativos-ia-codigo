"use client";
import { useState } from "react";
import { useApp, usePode } from "@/lib/store";
import { COPYS_EXEMPLO, CORPOS, CTAS, HOOKS, ICPS, PRODUCAO, SPECS, TIPOS_COPY, segundosFala } from "@/lib/mock";
import { Badge, Card, Empty, PageHead, Tabs } from "@/components/ui";
import { CopyBtn, Thumb } from "@/components/midia";

type Aba = "blocos" | "falas" | "formatos" | "voz" | "anuncios" | "naofazer";
const REGRAS = [
  ["Números: exemplos fictícios", "Não alegar resultados de produção; sem projeções."],
  ["Tom", "Conversa de igual pra igual com empresário. Sem guru, sem dinheiro fácil. Frustração = ineficiência, nunca fracasso."],
  ["Gancho", "Sempre cita o ativo que filtra (capital, loja, verba de tráfego…). No formato caixa abre com “Olha só. Se você assim como essa pessoa…”; no direto não cita “essa pessoa”."],
  ["Corpo", "Prova (número real) + contraste + “talvez seja exatamente isso que falta”."],
  ["CTA", "Bloco separado e intercambiável (WEB ou FRONT). O mesmo vídeo sai 2×."],
  ["Depoimento", "Só aluno real e autorizado. A IA não fabrica depoimento."],
];

export default function Conhecimento() {
  const s = useApp(); const pode = usePode();
  const [aba, setAba] = useState<Aba>("blocos");
  const [tipo, setTipo] = useState<"ganchos" | "corpos" | "ctas">("ganchos");
  const val = s.criativos.filter((c) => c.status === "validado" && c.anuncio);
  return (
    <>
      <PageHead title="Base de conhecimento" sub="Tudo o que as IAs leem antes de escrever. O que você corrige aqui muda o próximo lote.">
        {!pode("editar_kb") && <Badge tone="warn">somente leitura</Badge>}
      </PageHead>
      <Tabs value={aba} onChange={setAba} tabs={[
        { id: "blocos", label: "Blocos", n: HOOKS.length + CORPOS.length + CTAS.length }, { id: "falas", label: "Blocos de fala e tipos de copy", n: TIPOS_COPY.length }, { id: "formatos", label: "Formatos" },
        { id: "voz", label: "Voz e regras" }, { id: "anuncios", label: "Textos de anúncio validados", n: val.length }, { id: "naofazer", label: "NÃO FAZER", n: s.naoFazer.length }]} />
      {aba === "blocos" && <>
        <div className="flex gap-2 mb-3">{(["ganchos", "corpos", "ctas"] as const).map((t) => (
          <button key={t} onClick={() => setTipo(t)} className={`rounded-full border px-3 py-1 text-xs ${tipo === t ? "border-acc bg-acc/15 text-acc2" : "border-line text-mute"}`}>{t}</button>))}</div>
        <div className="grid gap-3 lg:grid-cols-2">
          {tipo === "ganchos" && HOOKS.map((h) => (
            <Card key={h.id} className="p-4 text-sm">
              <div className="flex flex-wrap items-center gap-1.5 mb-2"><b className="font-mono">{h.id}</b><Badge tone="acc">ICP-{h.icp}</Badge><Badge>{h.leva}</Badge><Badge>{h.formato_gravacao}</Badge>
                {h.status === "validado" ? <Badge tone="ok">✓ validado</Badge> : <Badge>{h.status}</Badge>}<span className="ml-auto"><CopyBtn text={h.fala} /></span></div>
              {h.pergunta_caixinha && <p className="text-xs rounded bg-black/40 px-2 py-1 mb-2">❓ {h.pergunta_caixinha}</p>}
              <p>{h.fala}</p>
              <p className="text-[11px] text-dim mt-2">{h.tema}{h.ativo_que_filtra && ` · ativo: ${h.ativo_que_filtra}`}{h.tom && ` · tom: ${h.tom}`}</p>
            </Card>))}
          {tipo === "corpos" && CORPOS.map((c) => (
            <Card key={c.id} className="p-4 text-sm"><div className="flex items-center gap-1.5 mb-2"><b className="font-mono">{c.id}</b><Badge>{c.leva}</Badge>
              {c.status === "validado" ? <Badge tone="ok">✓ validado</Badge> : <Badge>{c.status}</Badge>}{c.combina_com && <Badge tone="acc">{c.combina_com}</Badge>}</div>
              <p className="text-[11px] text-mute mb-1">{c.angulo}</p><p>{c.fala}</p></Card>))}
          {tipo === "ctas" && CTAS.map((c) => (
            <Card key={c.id} className="p-4 text-sm"><div className="flex items-center gap-1.5 mb-2"><b className="font-mono">{c.id}</b><Badge>{c.funil}</Badge><Badge tone={c.status === "validado" ? "ok" : "mute"}>{c.status}</Badge></div><p>{c.fala}</p></Card>))}
        </div>
      </>}
      {aba === "falas" && (
        <div className="space-y-4">
          <Card className="p-4 text-sm space-y-2">
            <div className="font-medium">Como marcar os blocos de fala (regra da demonstração)</div>
            <ul className="list-disc pl-5 text-mute space-y-1">
              <li>Toda copy sai com <b className="text-acc">|</b> em cada fechamento de fala. Cada bloco vira <b>uma geração de voz</b>, então a entonação fica contínua dentro dele.</li>
              <li><b>Um bloco acaba quando um assunto acaba</b> e o criador pode mudar a entonação sem parecer robô. Parece que ele pensou e falou um bloco por vez.</li>
              <li>Não fechar a cada frase. Não dividir por tempo. O CTA é um bloco só. Lista: cada item fecha.</li>
              <li>O lipsync divide o vídeo em partes de até 33 s, sempre num fechamento de fala; nunca corta o fim da copy.</li>
            </ul>
          </Card>
          <div className="grid gap-3 lg:grid-cols-2">
            {TIPOS_COPY.map((t) => { const ex = COPYS_EXEMPLO[t.id]; return (
              <Card key={t.id} className="p-4 text-sm">
                <div className="flex flex-wrap items-center gap-1.5 mb-1"><b>{t.nome}</b><Badge tone="acc">ICP-{ex.icp}</Badge><Badge>{t.gravacao}</Badge><Badge>{t.edicao}</Badge>
                  <span className="ml-auto text-[11px] text-dim">{ex.falas.length} blocos · ~{Math.round(segundosFala(ex.falas))} s</span></div>
                <p className="text-[11px] text-mute mb-2">Abertura: {t.abertura}</p>
                {ex.pergunta && <p className="text-xs rounded bg-black/40 px-2 py-1 mb-2">❓ {ex.pergunta}</p>}
                <p className="leading-relaxed">{ex.falas.map((f, i) => <span key={i}>{f}<b className="text-acc"> | </b></span>)}</p>
              </Card>); })}
          </div>
          <Card className="p-4 text-sm space-y-1">
            <div className="font-medium mb-1">Produção padrão</div>
            {(["voz", "lipsync", "edicao", "conferencia"] as const).map((k) => <p key={k} className="text-mute"><b className="text-ink capitalize">{k === "edicao" ? "Edição" : k === "conferencia" ? "Conferência" : k}:</b> {PRODUCAO[k]}</p>)}
          </Card>
        </div>
      )}
      {aba === "formatos" && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(SPECS.formatos as Record<string, Record<string, unknown>>).map(([k, v]) => {
            const ex = s.criativos.find((c) => c.status === "validado" && c.formato_edicao.toLowerCase().replace(" ", "_") === k);
            return (
              <Card key={k} className="p-4 flex gap-3">
                <Thumb midia={ex?.midia} className="w-20 shrink-0" />
                <div className="min-w-0 text-sm"><div className="font-medium uppercase">{k.replace("_", " ")}</div>
                  <pre className="mt-1 text-[10px] text-mute whitespace-pre-wrap break-words">{JSON.stringify(v, null, 1).replace(/[{}"]/g, "").trim()}</pre>
                  {ex && <div className="text-[11px] text-acc2 mt-1">exemplo validado: {ex.nome}</div>}</div>
              </Card>);
          })}
          <Card className="p-4 text-sm md:col-span-2 xl:col-span-3"><div className="font-medium mb-1">Regras gerais de edição (exemplos sintéticos)</div>
            <p className="text-mute text-xs">Corte seco, 2–4 emendas em ~45 s, pausas acima de 0,3 s cortadas, sem música, 3,4–4,0 palavras/s. Legenda opcional (A sem · B frase curta com número em CAIXA ALTA · C palavra a palavra).</p></Card>
        </div>
      )}
      {aba === "voz" && (
        <div className="grid gap-3 md:grid-cols-2">
          {REGRAS.map(([t, d]) => <Card key={t} className="p-4"><div className="font-medium text-sm mb-1">{t}</div><p className="text-sm text-mute">{d}</p></Card>)}
          <Card className="p-4 md:col-span-2"><div className="font-medium text-sm mb-2">ICPs</div>{ICPS.map((i) => <div key={i.id} className="text-sm text-mute">{i.nome}</div>)}</Card>
        </div>
      )}
      {aba === "anuncios" && (val.length ? <div className="grid gap-3 md:grid-cols-2">{val.map((c) => (
        <Card key={c.id} className="p-4 text-sm"><div className="font-mono text-xs mb-2">{c.nome}</div><p className="whitespace-pre-line">{c.anuncio!.principal[1]}</p>
          <p className="text-xs text-mute mt-2">{c.anuncio!.titulos[0]} · {c.anuncio!.descricoes[0]} · [{c.anuncio!.botao}]</p></Card>))}</div>
        : <Empty>Quando um criativo com texto de anúncio for marcado validado, o texto aparece aqui e vira exemplo para os próximos lotes.</Empty>)}
      {aba === "naofazer" && (
        <div className="space-y-2">
          {s.naoFazer.map((n) => (
            <Card key={n.id} className="p-3 flex gap-3">
              {n.midia && <Thumb midia={n.midia} className="w-12 shrink-0" />}
              <div className="text-sm"><div className="flex flex-wrap gap-1.5 items-center mb-1"><span className="font-mono text-xs">{n.criativo}</span>{n.motivos.map((m) => <Badge key={m} tone="bad">{m}</Badge>)}{n.trecho && <Badge>{n.trecho}</Badge>}</div>
                <p className="text-mute">{n.obs || "—"}</p><p className="text-[10px] text-dim mt-1">{n.quando}</p></div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
