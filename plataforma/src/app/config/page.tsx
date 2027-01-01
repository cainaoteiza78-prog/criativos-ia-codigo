"use client";
import { useEffect, useState } from "react";
import { Plus, UserCog } from "lucide-react";
import { useApp, usePode } from "@/lib/store";
import { FUNIS, ICPS, MODELOS, PRODUCAO } from "@/lib/mock";
import { PERMISSOES, type Funil, type Perfil, type Permissao } from "@/lib/types";
import { Badge, Btn, Card, Chips, Field, Modal, PageHead, Tabs, inputCls } from "@/components/ui";
import { SemPermissao } from "@/components/Shell";

export default function Config() {
  const s = useApp(); const pode = usePode();
  const [aba, setAba] = useState<"perfis" | "funis" | "custos" | "integracoes">("perfis");
  const [ed, setEd] = useState<Perfil | null>(null);
  const [links, setLinks] = useState(s.config.links);
  const [teto, setTeto] = useState(s.config.tetoMes);
  if (!pode("admin")) return <SemPermissao o_que="mexer nas configurações" />;
  return (
    <>
      <PageHead title="Configurações" />
      <Tabs value={aba} onChange={setAba} tabs={[{ id: "perfis", label: "Perfis e permissões", n: s.perfis.length }, { id: "funis", label: "Funis, CTAs e nomes" }, { id: "custos", label: "Custos" }, { id: "integracoes", label: "Integrações" }]} />
      {aba === "perfis" && <>
        <div className="flex justify-end mb-3"><Btn v="pri" onClick={() => setEd({ id: Math.random().toString(36).slice(2, 8), nome: "", email: "", modelo: "Aprovador", permissoes: MODELOS.Aprovador, funis: "todos", ativo: true })}><Plus size={15} /> Novo perfil</Btn></div>
        <Card className="divide-y divide-line">
          {s.perfis.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="size-9 rounded-full bg-acc/15 grid place-items-center text-acc2 font-semibold">{p.nome[0] ?? "?"}</div>
              <div className="flex-1 min-w-40"><div className="text-sm font-medium">{p.nome} {!p.ativo && <Badge tone="bad">desativado</Badge>}</div><div className="text-[11px] text-dim">{p.email}</div></div>
              <Badge tone="acc">{p.modelo}</Badge><span className="text-[11px] text-mute">{p.permissoes.length} permissões · {p.funis === "todos" ? "todos os funis" : p.funis.join(", ")}</span>
              <Btn v="ghost" className="h-8" onClick={() => setEd(p)}><UserCog size={14} /> Editar</Btn>
            </div>
          ))}
        </Card>
        <p className="text-[11px] text-dim mt-2">Os perfis ilustram permissões de interface; não há login de produção.</p>
      </>}
      {aba === "funis" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-medium">Link e botão de cada funil</h3>
            {FUNIS.map((f) => (
              <div key={f.id} className="grid grid-cols-[90px_1fr] gap-2 items-center">
                <div className="text-xs"><b>{f.id}</b><div className="text-dim">{f.botao}</div></div>
                <input className={`${inputCls} font-mono text-xs`} value={links[f.id] ?? ""} onChange={(e) => setLinks({ ...links, [f.id]: e.target.value })} />
              </div>
            ))}
            <p className="text-[11px] text-dim">O UTM entra sozinho: ?utm_source=meta&utm_content=[FUNIL][Lxx]Vyy</p>
            <Btn v="pri" onClick={() => s.salvarConfig({ links })}>Salvar links</Btn>
          </Card>
          <Card className="p-4 space-y-3 text-sm">
            <h3 className="font-medium">Padrão de nome</h3>
            <div className="font-mono rounded-lg bg-bg border border-line p-3">[WEB][L08]V03 CAIXA · CTA-WEB</div>
            <ul className="text-xs text-mute space-y-1 list-disc pl-4">
              <li><b>[FUNIL]</b> WEB, EMP, FM, APLICACAO, PROFILE</li><li><b>[Lxx]</b> leva</li><li><b>Vyy</b> número do roteiro; variação ganha <b>.2</b>, <b>.3</b></li>
              <li><b>FORMATO</b> de edição (reedição muda só aqui)</li><li><b>utm_content</b> = [FUNIL][Lxx]Vyy</li></ul>
            <h3 className="font-medium pt-2">ICPs</h3>{ICPS.map((i) => <div key={i.id} className="text-xs text-mute">{i.nome}</div>)}
          </Card>
        </div>
      )}
      {aba === "custos" && (
        <Card className="p-4 max-w-lg space-y-4">
          <Field label={`Teto mensal de API: US$ ${teto}`} hint="Passou de 80%: aviso no Início. Passou do teto: nada pago roda, nem com autorização."><input type="range" min={5} max={200} step={5} value={teto} onChange={(e) => setTeto(+e.target.value)} className="w-full accent-[#7fa8c2]" /></Field>
          <div className="text-sm space-y-1">{s.autorizacoes.map((a) => <div key={a.id} className="flex justify-between gap-3 text-xs"><span className="text-mute">{a.quando} · {a.descricao}</span><span className="tabular">{a.estado} · US$ {a.custo_usd.toFixed(2)}</span></div>)}</div>
          <Btn v="pri" onClick={() => s.salvarConfig({ tetoMes: teto })}>Salvar</Btn>
          <div className="border-t border-line pt-3 text-xs text-mute space-y-1">
            <div className="text-sm font-medium text-ink">Custo de produção (medido 30/11–01/12)</div>
            <p>Voz: ~US$ {PRODUCAO.usPorMin.voz.toFixed(2)}/min · Lipsync: ~US$ {PRODUCAO.usPorMin.lipsync.toFixed(2)}/min · Edição: grátis (PC).</p>
            <p><b>≈ US$ {(PRODUCAO.usPorMin.voz + PRODUCAO.usPorMin.lipsync).toFixed(2)} por minuto de voz gerada</b> (~US$ 1,15 num criativo de ~60 s pronto: ~72 s de voz acelerados 1,2x na edição).</p>
            <p>Se a edição passar a usar a Claude API: +~US$ 0,45/min no Opus 5.5 (estimativa).</p>
          </div>
        </Card>
      )}
      {aba === "integracoes" && (
        <div className="grid gap-3 md:grid-cols-2">
          {[["Google Drive", "Importar validados e brutos do criador", "simulado (sem conexão)"], ["CRM (Clint)", "Métricas por utm_content, só números agregados", "a configurar"],
            ["Gerenciador de Anúncios (Meta)", "Ler gasto/leads e subir anúncio como rascunho", "sem acesso ainda"], ["GPU (Modal)", "Voz por bloco de fala (L4, ~US$ 0,10/min) e lipsync checkpoint-5000 (A10G, ~US$ 0,85/min)", "simulado"],
            ["Claude API", "Roteiros e textos do anúncio", "simulado, sem cobrança"]].map(([n, d, st]) => (
            <Card key={n} className="p-4"><div className="flex items-center justify-between"><span className="text-sm font-medium">{n}</span><Badge tone={st.startsWith("conectado") ? "ok" : "mute"}>{st}</Badge></div><p className="text-xs text-mute mt-1">{d}</p></Card>))}
          <Card className="p-4 md:col-span-2 flex items-center justify-between"><span className="text-sm text-mute">Zerar a plataforma neste navegador (roteiros, esteira e revisão voltam ao início; nenhum vídeo real é produzido)</span><Btn v="bad" onClick={() => { if (confirm("Zerar tudo neste navegador?")) s.resetar(); }}>Zerar</Btn></Card>
        </div>
      )}
      <PerfilModal p={ed} onClose={() => setEd(null)} />
    </>
  );
}

function PerfilModal({ p, onClose }: { p: Perfil | null; onClose: () => void }) {
  const s = useApp();
  const [f, setF] = useState<Perfil | null>(p);
  useEffect(() => { if (p) setF(p); }, [p]);
  if (!f) return null;
  const toggle = (k: Permissao) => setF({ ...f, modelo: "Personalizado", permissoes: f.permissoes.includes(k) ? f.permissoes.filter((x) => x !== k) : [...f.permissoes, k] });
  const eu = f.id === "p1";
  return (
    <Modal open={!!p} onClose={onClose} title={f.nome ? `Perfil: ${f.nome}` : "Novo perfil"}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nome"><input className={inputCls} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
          <Field label="E-mail de login"><input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        </div>
        <Field label="Começar de um modelo">
          <Chips value={[f.modelo]} onChange={(v) => setF({ ...f, modelo: v[0], permissoes: MODELOS[v[0]] ?? f.permissoes })} opts={Object.keys(MODELOS).filter((m) => m !== "Admin" || eu).map((m) => ({ id: m, label: m }))} />
        </Field>
        <div>
          <div className="text-xs font-medium text-mute mb-2">Permissões</div>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {(Object.keys(PERMISSOES) as Permissao[]).filter((k) => k !== "admin" || eu).map((k) => (
              <label key={k} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm cursor-pointer hover:border-acc/50">
                <input type="checkbox" disabled={eu} checked={f.permissoes.includes(k)} onChange={() => toggle(k)} className="accent-[#7fa8c2]" />{PERMISSOES[k]}
              </label>))}
          </div>
          {eu && <p className="text-[11px] text-dim mt-2">Você é o único admin; suas permissões não mudam.</p>}
        </div>
        <Field label="Funis que esta pessoa vê">
          <Chips multi value={f.funis === "todos" ? FUNIS.map((x) => x.id) : f.funis} onChange={(v) => setF({ ...f, funis: v.length === FUNIS.length ? "todos" : (v as Funil[]) })} opts={FUNIS.map((x) => ({ id: x.id, label: x.id }))} />
        </Field>
        {!eu && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.ativo} onChange={(e) => setF({ ...f, ativo: e.target.checked })} className="accent-[#7fa8c2]" /> Ativo</label>}
        <div className="flex justify-end gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn v="pri" disabled={!f.nome.trim()} onClick={() => { s.salvarPerfil(f); onClose(); }}>Salvar perfil</Btn></div>
      </div>
    </Modal>
  );
}
