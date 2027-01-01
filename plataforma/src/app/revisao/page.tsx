"use client";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { Check, Columns2, ImageIcon, RefreshCw, X } from "lucide-react";
import { useApp, usePode, useVisivel } from "@/lib/store";
import type { Criativo } from "@/lib/types";
import { Badge, Btn, Card, Chips, Empty, Field, Modal, PageHead, Tabs, inputCls } from "@/components/ui";
import { AdPreview, Player, Thumb } from "@/components/midia";
import { AnuncioEditor } from "@/components/AnuncioEditor";

const EFEITO: Record<string, string> = {
  "Roteiro fraco": "Os próximos roteiros evitam esse ângulo; roteiro parecido ganha alerta na aprovação.",
  "Número/promessa proibida": "Os próximos roteiros evitam; roteiro parecido ganha alerta.",
  "Texto do anúncio": "Os próximos textos de anúncio evitam isso.",
  "Base ruim (cenário/luz)": "As bases usadas neste vídeo saem da rotação da fila.",
  "Lipsync / boca": "Fica registrado para ajuste do lipsync (não muda sozinho).",
  "Voz robótica": "Fica registrado para ajuste da voz (não muda sozinho).",
};
const MOTIVOS = ["Lipsync / boca", "Voz robótica", "Legenda errada", "Roteiro fraco", "Base ruim (cenário/luz)", "Edição (caixa/tela/prova)", "Texto do anúncio", "Número/promessa proibida", "Outro"];
const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export default function Revisao() {
  const s = useApp(); const pode = usePode(); const vis = useVisivel();
  const fila = s.criativos.filter((c) => c.status === "revisao" && !c.lixeira && vis(c.funil));
  const [id, setId] = useState<string | undefined>(fila[0]?.id);
  const c = s.criativos.find((x) => x.id === id && x.status === "revisao") ?? fila[0];
  if (!fila.length || !c) return <><PageHead title="Revisão" /><Empty>Nenhum vídeo esperando revisão. Eles chegam aqui quando a esteira termina a edição.</Empty></>;
  return (
    <>
      <PageHead title="Revisão final" sub="Vídeo e anúncio são aprovados juntos. Ajustes de edição re-renderizam de graça." />
      <div className="flex gap-2 overflow-x-auto pb-3 mb-2">
        {fila.map((f) => (
          <button key={f.id} onClick={() => setId(f.id)} className={clsx("shrink-0 flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left", f.id === c.id ? "border-acc bg-acc/10" : "border-line bg-panel")}>
            <Thumb midia={f.midia} className="w-7" /><span className="text-xs font-mono">{f.nome}</span>
          </button>
        ))}
      </div>
      <Painel key={c.id} c={c} podeAprovar={pode("aprovar_video")} />
    </>
  );
}

function Painel({ c, podeAprovar }: { c: Criativo; podeAprovar: boolean }) {
  const s = useApp();
  const [aba, setAba] = useState<"anuncio" | "edicao" | "fala">("anuncio");
  const [t, setT] = useState(0);
  const [cmp, setCmp] = useState(false);
  const [rep, setRep] = useState(false);
  const [var_, setVar] = useState(0);
  const v = useRef<HTMLVideoElement | null>(null);
  const [ed, setEd] = useState({ formato: c.formato_edicao, caixa: "preta", legenda: "B", broll: "timelapse de pedidos", prova: "mil", pilula: "R$ 100 fictícios", ate: 7 });
  const irmao = s.criativos.find((x) => x.codigo === c.codigo && x.id !== c.id);
  const marc = [{ t: 0.2, l: "início" }, { t: 8, l: "fim do gancho" }, ...(c.formato_edicao === "TELA DIVIDIDA" ? [{ t: ed.ate, l: "vira tela cheia" }] : []), { t: c.duracao_s - 9, l: "CTA" }];
  const a = c.anuncio;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(260px,360px)_1fr]">
      <div className="space-y-3 lg:sticky lg:top-6 self-start">
        <div className={clsx("grid gap-2", cmp && irmao && "grid-cols-2")}>
          <Player midia={c.midia} refCb={(x) => { v.current = x; }} onTime={setT} className="max-h-[70vh]" />
          {cmp && irmao && <div><Player midia={irmao.midia} className="max-h-[70vh]" /><div className="text-[11px] text-mute mt-1 truncate">{irmao.nome}</div></div>}
        </div>
        <div className="relative h-8 rounded-md bg-panel border border-line">
          <div className="absolute inset-y-0 left-0 bg-acc/15 rounded-l-md" style={{ width: `${(t / Math.max(c.duracao_s, 1)) * 100}%` }} />
          {marc.map((m) => (
            <button key={m.l} title={m.l} onClick={() => { if (v.current) v.current.currentTime = m.t; }}
              className="absolute top-0 bottom-0 w-0.5 bg-acc2 hover:bg-white" style={{ left: `${(m.t / Math.max(c.duracao_s, 1)) * 100}%` }}>
              <span className="absolute -top-4 -translate-x-1/2 text-[9px] text-dim whitespace-nowrap">{m.l}</span>
            </button>
          ))}
          <span className="absolute right-2 top-1.5 text-[11px] tabular text-mute">{fmt(t)} / {fmt(c.duracao_s)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="acc">{c.formato_edicao}</Badge><Badge>{c.cta}</Badge><Badge>base: {c.base}</Badge><Badge>{c.origem}</Badge>
          {c.demo && <Badge tone="warn">vídeo de exemplo</Badge>}
          {c.edicao_obs && c.midia?.startsWith("api:") && <Badge tone="warn">{c.edicao_obs}</Badge>}
        </div>
        {irmao && <Btn v="ghost" onClick={() => setCmp(!cmp)}><Columns2 size={15} /> {cmp ? "Fechar comparação" : `Comparar com ${irmao.formato_edicao}`}</Btn>}
        {podeAprovar && (
          <div className="flex gap-2 sticky bottom-16 md:static z-10 bg-bg/95 backdrop-blur p-2 -mx-2 rounded-xl md:p-0 md:mx-0 md:bg-transparent">
            <Btn v="bad" className="flex-1 h-11" onClick={() => setRep(true)}><X size={16} /> Reprovar</Btn>
            <Btn v="ok" className="flex-1 h-11" onClick={() => s.aprovarVideo(c.id)}><Check size={16} /> Aprovar vídeo + anúncio</Btn>
          </div>
        )}
      </div>

      <Card className="p-4 min-w-0">
        <div className="font-mono font-semibold mb-1">{c.nome}</div>
        <Tabs value={aba} onChange={setAba} tabs={[{ id: "anuncio", label: "Anúncio" }, { id: "edicao", label: "Ajustar edição" }, { id: "fala", label: "Transcrição" }]} />
        {aba === "anuncio" && (a ? (
          <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
            <AnuncioEditor a={a} onChange={(x) => s.editarAnuncio(c.id, x)} compacto />
            <div className="space-y-3">
              <div className="flex gap-1 text-[11px]">{["Curta", "Média", "Longa"].map((n, i) => <button key={n} onClick={() => setVar(i)} className={clsx("px-2 py-1 rounded", var_ === i ? "bg-acc/20 text-acc2" : "text-mute")}>{n}</button>)}</div>
              <AdPreview a={a} midia={c.midia} idx={var_} />
              <Btn v="ghost" className="w-full" onClick={() => { s.editarAnuncio(c.id, { ...a, capa: Math.round(t * 10) / 10 }); s.avisar(`Capa = quadro de ${fmt(t)}`); }}>
                <ImageIcon size={15} /> Usar o quadro atual ({fmt(t)}) como capa
              </Btn>
              <p className="text-[11px] text-dim">Capa atual: {fmt(a.capa ?? 1)}. Saída: 9:16 e 4:5 (recorte), × CTA-WEB e CTA-FRONT, + .srt.</p>
            </div>
          </div>
        ) : <Empty>Sem texto de anúncio.</Empty>)}
        {aba === "edicao" && (
          <div className="space-y-4 max-w-xl">
            <Field label="Formato de edição"><Chips value={[ed.formato]} onChange={(x) => setEd({ ...ed, formato: x[0] })} opts={["CAIXA", "TELA DIVIDIDA", "PROF", "DIRETO"].map((f) => ({ id: f, label: f }))} /></Field>
            {ed.formato === "CAIXA" && <Field label="Estilo da caixinha"><Chips value={[ed.caixa]} onChange={(x) => setEd({ ...ed, caixa: x[0] })} opts={[{ id: "preta", label: "Preta translúcida" }, { id: "ig_branco", label: "Branca do Instagram" }]} /></Field>}
            {ed.formato === "TELA DIVIDIDA" && <div className="grid grid-cols-2 gap-3">
              <Field label="Vídeo de apoio (embaixo)"><select className={inputCls} value={ed.broll} onChange={(e) => setEd({ ...ed, broll: e.target.value })}>{["timelapse de pedidos", "mãos organizando material", "Criador em outro cenário", "print no notebook"].map((b) => <option key={b}>{b}</option>)}</select></Field>
              <Field label={`Vira tela cheia em ~${ed.ate}s`}><input type="range" min={3} max={12} value={ed.ate} onChange={(e) => setEd({ ...ed, ate: +e.target.value })} className="w-full accent-[#7fa8c2]" /></Field>
            </div>}
            <Field label="Legenda queimada no vídeo"><Chips value={[ed.legenda]} onChange={(x) => setEd({ ...ed, legenda: x[0] })} opts={[{ id: "A", label: "Sem legenda" }, { id: "B", label: "Frase curta + número em CAIXA ALTA" }, { id: "C", label: "Palavra a palavra c/ contorno" }]} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prova: palavra que chama o print"><input className={inputCls} value={ed.prova} onChange={(e) => setEd({ ...ed, prova: e.target.value })} /></Field>
              <Field label="Pílula verde"><input className={inputCls} value={ed.pilula} onChange={(e) => setEd({ ...ed, pilula: e.target.value })} /></Field>
            </div>
            <Field label="Print da prova"><div className="rounded-lg border border-dashed border-line p-3 text-xs text-mute">Arraste o print do painel aqui</div></Field>
            <Btn v="pri" onClick={() => s.avisar("Re-render na fila (local, grátis)")}><RefreshCw size={15} /> Re-renderizar (grátis)</Btn>
          </div>
        )}
        {aba === "fala" && <p className="text-sm leading-relaxed text-mute whitespace-pre-line">{c.transcricao || "—"}</p>}
      </Card>
      <ReprovarVideo c={c} open={rep} onClose={() => setRep(false)} t={t} />
    </div>
  );
}

function ReprovarVideo({ c, open, onClose, t }: { c: Criativo; open: boolean; onClose: () => void; t: number }) {
  const s = useApp();
  const [m, setM] = useState<string[]>([]);
  const [ini, setIni] = useState(""); const [fim, setFim] = useState(""); const [obs, setObs] = useState("");
  useEffect(() => { if (open) { setIni(fmt(Math.max(0, t - 2))); setFim(fmt(t + 2)); } }, [open, t]);
  return (
    <Modal open={open} onClose={onClose} title={`Reprovar ${c.nome}`}>
      <Field label="O que está errado"><Chips multi value={m} onChange={setM} opts={MOTIVOS.map((x) => ({ id: x, label: x }))} /></Field>
      {m.length > 0 && <ul className="mt-2 space-y-0.5 text-[11px] text-dim">{m.map((x) => <li key={x}>• {EFEITO[x] ?? "Fica registrado no NÃO FAZER."}</li>)}</ul>}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Field label="Trecho: de"><input className={inputCls} value={ini} onChange={(e) => setIni(e.target.value)} /></Field>
        <Field label="até"><input className={inputCls} value={fim} onChange={(e) => setFim(e.target.value)} /></Field>
      </div>
      <div className="mt-4"><Field label="Por que não foi aprovado?"><textarea className={inputCls} rows={3} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="ex.: o gancho demora a chegar na dor; a boca atrasa quando ele vira o rosto" /></Field></div>
      <div className="flex justify-end gap-2 mt-4"><Btn v="ghost" onClick={onClose}>Cancelar</Btn>
        <Btn v="bad" disabled={!m.length || obs.trim().length < 8} onClick={() => { s.reprovarVideo(c.id, m, `${ini}–${fim}`, obs); onClose(); }}>Reprovar e salvar em NÃO FAZER</Btn></div>
    </Modal>
  );
}
