"use client";
import { useState } from "react";
import { Rocket, ThumbsDown, Trophy, Wand2 } from "lucide-react";
import { useApp, usePode, useVisivel } from "@/lib/store";
import type { Criativo, Metricas } from "@/lib/types";
import { Badge, Btn, Card, Chips, Empty, Modal, PageHead, StatusBadge, Tabs } from "@/components/ui";
import { BaixarPacote, CopyBtn, Thumb } from "@/components/midia";

const brl = (n?: number) => (n == null || isNaN(n) ? "—" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }));

export default function EmTeste() {
  const s = useApp(); const pode = usePode(); const vis = useVisivel();
  const [aba, setAba] = useState<"subir" | "teste" | "resultado">("teste");
  const [varC, setVarC] = useState<Criativo | null>(null);
  const vivos = s.criativos.filter((c) => !c.lixeira && vis(c.funil));
  const subir = vivos.filter((c) => c.status === "aprovado");
  const teste = vivos.filter((c) => c.status === "em_teste");
  const res = vivos.filter((c) => c.status === "validado" || c.status === "nao_validou");
  return (
    <>
      <PageHead title="Em teste" sub="Sem regra fixa: você olha as métricas e marca validado. Métricas só por criativo, sem dados de lead." />
      <Tabs value={aba} onChange={setAba} tabs={[{ id: "subir", label: "Prontos para subir", n: subir.length }, { id: "teste", label: "Rodando", n: teste.length }, { id: "resultado", label: "Resultados", n: res.length }]} />
      {aba === "subir" && (subir.length ? <div className="space-y-2">{subir.map((c) => (
        <Card key={c.id} className="p-3 flex flex-wrap items-center gap-3">
          <Thumb midia={c.midia} className="w-10" />
          <div className="flex-1 min-w-48"><div className="font-mono text-sm">{c.nome}</div><div className="flex items-center gap-2 text-[11px] text-mute">utm_content: {c.codigo} <CopyBtn text={c.codigo} /></div></div>
          <BaixarPacote c={c} />
          <Btn v="ok" onClick={() => s.subiuNoMeta(c.id)}><Rocket size={15} /> Já subi no Meta</Btn>
        </Card>))}</div> : <Empty>Nada esperando para subir. Os vídeos aprovados na Revisão aparecem aqui.</Empty>)}

      {aba === "teste" && (teste.length ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] text-mute border-b border-line">
              <th className="p-3 font-medium">Criativo</th><th className="p-2 font-medium">Gasto</th><th className="p-2 font-medium">Leads</th><th className="p-2 font-medium">MQL</th>
              <th className="p-2 font-medium">Faturamento</th><th className="p-2 font-medium">CPL</th><th className="p-2 font-medium">Custo/MQL</th><th className="p-2" /></tr></thead>
            <tbody>{teste.map((c) => <Linha key={c.id} c={c} pode={pode("importar_metricas")} />)}</tbody>
          </table>
        </Card>) : <Empty>Nenhum criativo rodando.</Empty>)}

      {aba === "resultado" && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
          {res.map((c) => (
            <Card key={c.id} className="p-2">
              <Thumb midia={c.midia} dur={c.duracao_s} />
              <div className="mt-2 text-xs font-mono truncate">{c.nome}</div>
              <div className="flex items-center justify-between mt-1"><StatusBadge s={c.status} />{c.metricas?.mql != null && <span className="text-[11px] text-mute">{c.metricas.mql} MQL</span>}</div>
              {c.status === "validado" && pode("criar_lote") && <Btn className="w-full mt-2 h-8 text-xs" onClick={() => setVarC(c)}><Wand2 size={13} /> Gerar variações</Btn>}
            </Card>
          ))}
        </div>
      )}
      <Variacoes c={varC} onClose={() => setVarC(null)} />
    </>
  );
}

function Linha({ c, pode }: { c: Criativo; pode: boolean }) {
  const s = useApp();
  const [m, setM] = useState<Metricas>(c.metricas ?? {});
  const num = (k: keyof Metricas) => (
    <input type="number" disabled={!pode} value={(m[k] as number | undefined) ?? ""} onChange={(e) => setM({ ...m, [k]: e.target.value === "" ? undefined : +e.target.value })}
      onBlur={() => s.salvarMetricas(c.id, m)} className="w-20 rounded-md bg-bg border border-line px-2 py-1 text-sm tabular outline-none focus:border-acc/70" />
  );
  return (
    <tr className="border-b border-line/60 last:border-0">
      <td className="p-3"><div className="flex items-center gap-2"><Thumb midia={c.midia} className="w-7 shrink-0" /><div><div className="font-mono text-xs">{c.nome}</div>
        {c.metricas?.atualizado && <div className="text-[10px] text-dim">atualizado {c.metricas.atualizado}</div>}</div></div></td>
      <td className="p-2">{num("gasto")}</td><td className="p-2">{num("leads")}</td><td className="p-2">{num("mql")}</td><td className="p-2">{num("faturamento")}</td>
      <td className="p-2 tabular text-mute">{m.gasto && m.leads ? brl(m.gasto / m.leads) : "—"}</td>
      <td className="p-2 tabular text-mute">{m.gasto && m.mql ? brl(m.gasto / m.mql) : "—"}</td>
      <td className="p-2">{pode && <div className="flex gap-1 justify-end">
        <Btn v="ghost" className="h-8" title="Não validou" onClick={() => s.marcarResultado(c.id, false)}><ThumbsDown size={14} /></Btn>
        <Btn v="ok" className="h-8" onClick={() => s.marcarResultado(c.id, true)}><Trophy size={14} /> Validou</Btn></div>}</td>
    </tr>
  );
}

function Variacoes({ c, onClose }: { c: Criativo | null; onClose: () => void }) {
  const s = useApp();
  const [t, setT] = useState<string[]>(["Outro formato de edição"]);
  const ops = ["Outro formato de edição", "Outro formato de gravação", "Trocar o gancho", "Trocar o corpo", "Outro cenário (base)"];
  return (
    <Modal open={!!c} onClose={onClose} title={`Variações de ${c?.nome}`}>
      <p className="text-sm text-mute mb-3">Cada tipo vira um roteiro filho em <b>Roteiros</b>, ligado a este validado (árvore genealógica).</p>
      <Chips multi value={t} onChange={setT} opts={ops.map((o) => ({ id: o, label: o }))} />
      <div className="mt-3"><Badge tone="mute">trocar gancho/corpo usa a IA: entra no pedido de autorização</Badge></div>
      <div className="flex justify-end gap-2 mt-5"><Btn v="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn v="pri" disabled={!t.length} onClick={() => { if (c) s.gerarVariacoes(c.id, t); onClose(); }}><Wand2 size={15} /> Criar {t.length} variação(ões)</Btn></div>
    </Modal>
  );
}
