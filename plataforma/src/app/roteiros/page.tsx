"use client";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Megaphone, Pencil, Trash2, X } from "lucide-react";
import { juntarFalas, separarFalas, useApp, usePode, useVisivel } from "@/lib/store";
import { TIPOS_COPY, segundosFala, segundosFinal } from "@/lib/mock";
import { alertasRoteiro } from "@/lib/alertas";
import type { Roteiro } from "@/lib/types";
import { Badge, Btn, Card, Empty, Field, Modal, PageHead, Tabs, inputCls } from "@/components/ui";
import { AnuncioEditor } from "@/components/AnuncioEditor";
import { SemPermissao } from "@/components/Shell";

export default function Roteiros() {
  const s = useApp(); const pode = usePode(); const vis = useVisivel();
  const [aba, setAba] = useState<Roteiro["status"]>("aguardando");
  const [sel, setSel] = useState<string[]>([]);
  const [foco, setFoco] = useState(0);
  const [reprovar, setReprovar] = useState<Roteiro | null>(null);
  const lista = s.roteiros.filter((r) => r.status === aba && vis(r.funil));
  const alertas = useMemo(() => Object.fromEntries(s.roteiros.map((r) => [r.id, alertasRoteiro(r, s.naoFazer)])), [s.roteiros, s.naoFazer]);
  const semAlerta = lista.filter((r) => !alertas[r.id].length).map((r) => r.id);

  useEffect(() => {
    if (aba !== "aguardando") return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("textarea,input,select")) return;
      const r = lista[foco]; if (!r) return;
      if (e.key === "ArrowDown" || e.key === "j") setFoco(Math.min(foco + 1, lista.length - 1));
      if (e.key === "ArrowUp" || e.key === "k") setFoco(Math.max(foco - 1, 0));
      if (e.key === "a" && pode("aprovar_roteiro")) s.aprovarRoteiros([r.id]);
      if (e.key === "r" && pode("aprovar_roteiro")) setReprovar(r);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [lista, foco, aba, s, pode]);
  const primeiro = useRef(true);
  useEffect(() => { if (primeiro.current) { primeiro.current = false; return; } document.getElementById(`rot-${lista[foco]?.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [foco]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pode("ver_biblioteca")) return <SemPermissao o_que="ver roteiros" />;
  return (
    <>
      <PageHead title="Roteiros" sub="Aprove o texto falado e o texto do anúncio juntos. Reprovado é descartado para sempre.">
        {aba === "aguardando" && pode("aprovar_roteiro") &&
          <Btn disabled={!semAlerta.length} onClick={() => s.aprovarRoteiros(semAlerta)}>Aprovar os {semAlerta.length} sem alerta</Btn>}
      </PageHead>
      <Tabs value={aba} onChange={(t) => { setAba(t); setFoco(0); setSel([]); }} tabs={[
        { id: "aguardando", label: "Para aprovar", n: s.roteiros.filter((r) => r.status === "aguardando").length },
        { id: "aprovado", label: "Aprovados", n: s.roteiros.filter((r) => r.status === "aprovado").length },
        { id: "reprovado", label: "Reprovados", n: s.roteiros.filter((r) => r.status === "reprovado").length }]} />
      {aba === "aguardando" && <p className="hidden md:block text-[11px] text-dim -mt-2 mb-3">Atalhos: ↑↓ navega · A aprova · R reprova. No celular: deslize → aprova, ← reprova.</p>}
      {lista.length > 0 && pode("aprovar_roteiro") && (() => {
        const ids = sel.length ? sel : lista.map((r) => r.id), qual = sel.length ? `${sel.length} selecionada${sel.length > 1 ? "s" : ""}` : `todas (${lista.length})`;
        const todas = sel.length === lista.length;
        return (
          <div className="sticky top-12 md:top-0 z-20 -mx-1 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel/95 backdrop-blur px-3 py-2">
            <label className="flex items-center gap-2 text-sm mr-auto cursor-pointer select-none">
              <input type="checkbox" checked={todas} onChange={(e) => setSel(e.target.checked ? lista.map((r) => r.id) : [])} className="accent-[#7fa8c2] size-4" />
              {sel.length ? `${sel.length} de ${lista.length} selecionadas` : "Selecionar todas"}
            </label>
            {aba === "aguardando" && <>
              <Btn v="ok" className="h-8" onClick={() => { if (sel.length || confirm(`Aprovar todas as ${lista.length} copys? Vai pedir autorização do gasto de produção.`)) { s.aprovarRoteiros(ids); setSel([]); } }}><Check size={14} /> Aprovar {qual}</Btn>
              <Btn v="bad" className="h-8" onClick={() => { if (confirm(`Reprovar ${qual}? Reprovado é descartado para sempre.`)) { s.reprovarRoteiros(ids); setSel([]); } }}><X size={14} /> Reprovar {qual}</Btn>
            </>}
            <Btn v="ghost" className="h-8 text-bad" onClick={() => { if (confirm(`Apagar ${qual}? Some da plataforma e não dá para desfazer.`)) { s.apagarRoteiros(ids); setSel([]); } }}><Trash2 size={14} /> Apagar {qual}</Btn>
          </div>
        );
      })()}
      {!lista.length && <Empty>Nada aqui. Gere um lote em <b>Novo lote</b> ou combine blocos no <b>Frankenstein</b>.</Empty>}
      <div className="space-y-3">
        {lista.map((r, i) => (
          <RoteiroCard key={r.id} r={r} foco={aba === "aguardando" && i === foco} onFoco={() => setFoco(i)} alertas={alertas[r.id]}
            sel={sel.includes(r.id)} onSel={(v) => setSel(v ? [...sel, r.id] : sel.filter((x) => x !== r.id))}
            podeAprovar={pode("aprovar_roteiro") && r.status === "aguardando"} podeSel={pode("aprovar_roteiro")} onReprovar={() => setReprovar(r)} />
        ))}
      </div>
      <ReprovarModal r={reprovar} onClose={() => setReprovar(null)} />
    </>
  );
}

function RoteiroCard({ r, foco, onFoco, alertas, sel, onSel, podeAprovar, podeSel, onReprovar }: {
  r: Roteiro; foco: boolean; onFoco: () => void; alertas: ReturnType<typeof alertasRoteiro>; sel: boolean; onSel: (v: boolean) => void; podeAprovar: boolean; podeSel: boolean; onReprovar: () => void;
}) {
  const s = useApp();
  const [edit, setEdit] = useState(false);
  const [ad, setAd] = useState(false);
  const x0 = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
  const blocos: [keyof Roteiro, string][] = [["gancho", "Gancho"], ["corpo", "Corpo"], ["cta", "CTA"]];
  return (
    <Card id={`rot-${r.id}`} onClick={onFoco}
      onTouchStart={(e) => { if (podeAprovar && !edit) x0.current = e.touches[0].clientX; }}
      onTouchMove={(e) => x0.current != null && setDx(e.touches[0].clientX - x0.current)}
      onTouchEnd={() => { if (dx > 110) s.aprovarRoteiros([r.id]); else if (dx < -110) onReprovar(); x0.current = null; setDx(0); }}
      style={{ transform: dx ? `translateX(${dx}px)` : undefined }}
      className={clsx("p-4 transition", foco && "border-acc/70 ring-1 ring-acc/30", dx > 60 && "border-ok", dx < -60 && "border-bad")}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {podeSel && <input type="checkbox" checked={sel} onChange={(e) => onSel(e.target.checked)} className="accent-[#7fa8c2] size-4" />}
        <span className="font-mono text-sm font-semibold">{r.codigo}</span>
        <Badge tone="acc">ICP-{r.icp}</Badge>
        {r.tipo && <Badge tone="ok">{TIPOS_COPY.find((t) => t.id === r.tipo)?.nome ?? r.tipo}</Badge>}
        <Badge>{r.origem}{r.hookId && ` · ${r.hookId} + ${r.corpoId}`}{r.pai && ` · de ${r.pai}`}</Badge>
        {r.formatos_edicao.map((f) => <Badge key={f}>{f}</Badge>)}
        {r.ativo && <span className="text-[11px] text-dim">ativo: {r.ativo}</span>}
        <span className="ml-auto flex gap-1">
          {r.status === "aguardando" && <Btn v="ghost" className="h-8" onClick={() => setEdit(!edit)}><Pencil size={14} />{edit ? "Fechar" : "Editar"}</Btn>}
          {podeSel && <Btn v="ghost" className="h-8 text-dim hover:text-bad" onClick={() => { if (confirm(`Apagar ${r.codigo}?`)) s.apagarRoteiros([r.id]); }}><Trash2 size={14} /></Btn>}
        </span>
      </div>
      {r.pergunta && r.formatos_gravacao.includes("caixa") && (
        <div className="mb-3 rounded-lg bg-black/40 border border-line px-3 py-2 text-sm"><span className="text-[10px] uppercase tracking-wider text-dim block">Caixinha (só visual)</span>
          {edit ? <textarea className={inputCls} rows={2} value={r.pergunta} onChange={(e) => s.editarRoteiro(r.id, { pergunta: e.target.value })} /> : r.pergunta}
        </div>
      )}
      {r.falas?.length ? <Falas r={r} edit={edit} /> : <div className="grid gap-2">
        {blocos.map(([k, t]) => (
          <div key={k} className="grid md:grid-cols-[70px_1fr] gap-1 md:gap-3">
            <span className="text-[10px] uppercase tracking-wider text-dim pt-1">{t}</span>
            {edit ? <textarea className={inputCls} rows={k === "corpo" ? 4 : 2} value={r[k] as string} onChange={(e) => s.editarRoteiro(r.id, { [k]: e.target.value })} />
              : <p className="text-sm leading-relaxed">{r[k] as string}</p>}
          </div>
        ))}
      </div>}
      {alertas.length > 0 && (
        <div className="mt-3 space-y-1">
          {alertas.map((a, i) => <div key={i} className={clsx("flex items-center gap-1.5 text-xs", a.tom === "bad" ? "text-bad" : "text-warn")}><AlertTriangle size={13} />{a.txt}</div>)}
        </div>
      )}
      <button onClick={() => setAd(!ad)} className="mt-3 flex items-center gap-1.5 text-xs text-acc2"><Megaphone size={14} /> Texto do anúncio <ChevronDown size={14} className={clsx("transition", ad && "rotate-180")} /></button>
      {ad && <div className="mt-3"><AnuncioEditor a={r.anuncio} ro={r.status !== "aguardando"} onChange={(a) => s.editarRoteiro(r.id, { anuncio: a })} /></div>}
      {r.motivo && <p className="mt-2 text-xs text-mute">{r.status === "reprovado" ? "Motivo" : "Pedido"}: {r.motivo}</p>}
      {podeAprovar && (
        <div className="mt-4 flex gap-2 justify-end">
          <Btn v="bad" className="h-10 md:h-9 flex-1 md:flex-none" onClick={onReprovar}><X size={15} /> Reprovar</Btn>
          <Btn v="ok" className="h-10 md:h-9 flex-1 md:flex-none" onClick={() => s.aprovarRoteiros([r.id])}><Check size={15} /> Aprovar</Btn>
        </div>
      )}
    </Card>
  );
}

/** Blocos de fala (kb/blocos-de-fala.md): cada bloco = 1 geração de voz. Editar = texto com "|" em cada fechamento. */
function Falas({ r, edit }: { r: Roteiro; edit: boolean }) {
  const s = useApp(); const falas = r.falas ?? [];
  const [txt, setTxt] = useState(juntarFalas(falas));
  useEffect(() => { if (!edit) setTxt(juntarFalas(r.falas ?? [])); }, [edit, r.falas]);
  const seg = (f: string) => segundosFala([f]);
  if (edit) return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-dim mb-1">Copy falada · marque “|” onde um assunto acaba e o Apresentador pode mudar a entonação</div>
      <textarea className={`${inputCls} font-[inherit] leading-relaxed`} rows={7} value={txt}
        onChange={(e) => { setTxt(e.target.value); const f = separarFalas(e.target.value); if (f.length) s.editarRoteiro(r.id, { falas: f }); }} />
      <p className="text-[11px] text-dim mt-1">{separarFalas(txt).length} blocos · ~{Math.round(segundosFala(separarFalas(txt)))} s de voz · ~{Math.round(segundosFinal(separarFalas(txt)))} s no vídeo pronto (alvo ~60 s). Não feche a cada frase nem divida por tempo; o CTA é um bloco só.</p>
    </div>
  );
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-dim"><span>Blocos de fala ({falas.length})</span><span className="normal-case tracking-normal">~{Math.round(segundosFala(falas))} s de voz · ~{Math.round(segundosFinal(falas))} s pronto</span></div>
      {falas.map((f, i) => (
        <div key={i} className="grid grid-cols-[26px_1fr_auto] gap-2 items-start rounded-lg border border-line bg-black/20 px-2.5 py-2">
          <span className="text-[11px] font-mono text-acc2 pt-0.5">{i + 1}</span>
          <p className="text-sm leading-relaxed">{f}<span className="text-acc font-bold"> |</span></p>
          <span className={clsx("text-[11px] tabular pt-0.5", seg(f) > 30 ? "text-warn" : "text-dim")}>{seg(f).toFixed(0)}s</span>
        </div>
      ))}
    </div>
  );
}

function ReprovarModal({ r, onClose }: { r: Roteiro | null; onClose: () => void }) {
  const s = useApp(); const [m, setM] = useState("");
  return (
    <Modal open={!!r} onClose={onClose} title={`Reprovar ${r?.codigo}`}>
      <p className="text-sm text-mute mb-3">O roteiro sai do pool e não é reaproveitado. O motivo ajuda a IA a não repetir o erro.</p>
      <Field label="Motivo (opcional)"><textarea autoFocus className={inputCls} rows={3} value={m} onChange={(e) => setM(e.target.value)} placeholder="ex.: gancho genérico, sem ativo que filtra" /></Field>
      <div className="flex justify-end gap-2 mt-4"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn v="bad" onClick={() => { if (r) s.reprovarRoteiro(r.id, m || undefined); setM(""); onClose(); }}>Reprovar</Btn></div>
    </Modal>
  );
}
