"use client";
import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Clock, Lock, RotateCcw, Trash2 } from "lucide-react";
import { useApp, usePode } from "@/lib/store";
import { BASES } from "@/lib/mock";
import type { Job } from "@/lib/types";
import { Badge, Btn, Card, PageHead, Tabs } from "@/components/ui";
import { Thumb } from "@/components/midia";

const COLS: { id: Job["etapa"]; t: string; d: string }[] = [
  { id: "voz", t: "Voz", d: "1 geração por bloco (Modal)" },
  { id: "lipsync", t: "Lipsync", d: "partes em paralelo (Modal)" }, { id: "edicao", t: "Edição", d: "edição + conferência (PC)" }, { id: "pronto", t: "Pronto", d: "foi para Revisão" },
];

export default function Producao() {
  const s = useApp(); const pode = usePode();
  const [aba, setAba] = useState<"esteira" | "bases">("esteira");
  const pend = s.autorizacoes.filter((a) => a.estado === "pendente" && s.jobs.some((j) => j.lote === a.lote && j.estado === "aguardando_autorizacao"));
  return (
    <>
      <PageHead title="Produção" sub="Cada criativo aprovado anda sozinho pela esteira. Etapas pagas só andam com autorização.">
        {s.jobs.some((j) => j.etapa === "pronto") ? <Btn onClick={() => { if (confirm("Tirar da esteira todos os cards prontos? (os vídeos continuam na Revisão/Biblioteca)")) s.apagarJobs(s.jobs.filter((j) => j.etapa === "pronto").map((j) => j.id)); }}><Trash2 size={14} /> Limpar prontos</Btn> : null}
      </PageHead>
      <Tabs value={aba} onChange={setAba} tabs={[{ id: "esteira", label: "Esteira", n: s.jobs.filter((j) => j.etapa !== "pronto").length }, { id: "bases", label: "Bases do criador", n: BASES.length }]} />
      {aba === "esteira" ? <>
        {pend.map((a) => (
          <Card key={a.id} className="mb-4 p-3 border-warn/40 bg-warn/5 flex flex-wrap items-center gap-3">
            <Lock size={16} className="text-warn" /><span className="text-sm flex-1">{a.descricao} · lote {a.lote}</span>
            <b className="tabular">US$ {a.custo_usd.toFixed(2)}</b>
            {pode("autorizar_gasto") ? <Btn v="pri" onClick={() => s.autorizar(a.id, true)}>Autorizar</Btn> : <Badge tone="warn">aguardando o admin</Badge>}
          </Card>
        ))}
        <div className="flex gap-3 overflow-x-auto pb-3 snap-x">
          {COLS.map((c) => {
            const js = s.jobs.filter((j) => j.etapa === c.id);
            return (
              <div key={c.id} className="w-64 xl:w-auto xl:flex-1 xl:min-w-0 shrink-0 snap-start">
                <div className="flex items-baseline justify-between px-1 mb-2"><span className="text-sm font-medium">{c.t} <span className="text-dim text-xs">{js.length}</span></span><span className="text-[10px] text-dim">{c.d}</span></div>
                <div className="space-y-2 min-h-24 rounded-xl bg-panel/40 border border-line/60 p-2">
                  {js.map((j) => <JobCard key={j.id} j={j} />)}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-dim mt-2">Roda um criativo por vez (~20–30 min cada). Se der erro, a fila pausa e nada mais gasta até você clicar em Refazer. A página pode ficar fechada; ao voltar, os cards se atualizam.</p>
      </> : (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {BASES.map((b) => (
            <Card key={b.id} className="p-2">
              <Thumb midia={b.midia} />
              <div className="mt-2 text-sm font-medium truncate">{b.nome}</div>
              <div className="flex flex-wrap gap-1 mt-1"><Badge>{b.cenario}</Badge><Badge>{b.resolucao}</Badge></div>
              <div className="text-[11px] text-mute mt-1.5">{b.obs}</div>
              <div className="text-[11px] text-dim mt-1">conferido {b.conferido} · {b.usos} usos</div>
            </Card>
          ))}
          <Card className="p-2 border-dashed grid place-items-center text-center text-xs text-mute min-h-48">+ Enviar base nova<br />(confere 1 quadro antes de liberar)</Card>
        </div>
      )}
    </>
  );
}

function JobCard({ j }: { j: Job }) {
  const s = useApp();
  return (
    <div className={clsx("rounded-lg border bg-panel p-2.5 text-xs", j.estado === "erro" ? "border-bad/50" : j.estado === "aguardando_autorizacao" ? "border-warn/40" : "border-line")}>
      <div className="font-mono font-medium text-[12px] truncate">{j.nome}</div>
      <div className="text-dim mt-0.5 truncate">{j.base ?? "base: automática"} · {j.cta}</div>
      <div className="flex items-center gap-2 mt-2">
        {j.estado === "rodando" && <><div className="flex-1 h-1 rounded bg-line overflow-hidden"><div className="h-full bg-acc" style={{ width: `${j.progresso ?? 20}%` }} /></div><span className="tabular text-mute">{j.progresso ?? 20}%</span></>}
        {j.estado === "fila" && <span className="flex items-center gap-1 text-mute"><Clock size={12} /> na fila</span>}
        {j.estado === "aguardando_autorizacao" && <span className="flex items-center gap-1 text-warn"><Lock size={12} /> aguardando autorização</span>}
        {j.estado === "ok" && j.etapa === "pronto" && <Link href="/revisao" className="text-ok">✓ ir para revisão →</Link>}
        {j.estado === "erro" && <span className="flex items-center gap-1 text-bad"><AlertTriangle size={12} /> erro</span>}
        <span className="ml-auto tabular text-dim">US$ {j.custo_usd.toFixed(2)}</span>
        {j.estado !== "rodando" &&
          <button onClick={() => { if (confirm(`Apagar o card ${j.nome}?${j.estado === "ok" ? " (o vídeo continua na Revisão)" : ""}`)) s.apagarJobs([j.id]); }} className="text-dim hover:text-bad" title="Apagar card"><Trash2 size={13} /></button>}
      </div>
      {j.aviso && <p className="mt-2 text-warn">⚠ {j.aviso}</p>}
      {j.estado === "rodando" && j.log && <pre className="mt-2 max-h-16 overflow-hidden whitespace-pre-wrap text-[10px] text-dim">{j.log.trim().split("\n").slice(-2).join("\n")}</pre>}
      {j.erro && <><p className="mt-2 text-bad/90 break-words">{j.erro}</p><Btn className="mt-2 h-7 text-xs w-full" onClick={() => s.refazerJob(j.id)}><RotateCcw size={12} /> Refazer (continua de onde parou)</Btn></>}
    </div>
  );
}
