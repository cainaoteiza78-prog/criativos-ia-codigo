"use client";
import clsx from "clsx";
import { Check, Copy, Heart, MessageCircle, Send, Bookmark, Download, Play } from "lucide-react";
import { useState } from "react";
import type { Anuncio, Criativo } from "@/lib/types";

/** "api:<nome>" = vídeo gerado pela fila (work/plataforma/videos); o resto vem de /public/media. */
export const urlMidia = (m: string, ext: "mp4" | "jpg") => (m.startsWith("api:") ? `/api/midia/${m.slice(4)}.${ext}` : `/media/${m}.${ext}`);

export function Thumb({ midia, className, dur }: { midia?: string; className?: string; dur?: number }) {
  return (
    <div className={clsx("relative aspect-[9/16] rounded-lg overflow-hidden bg-panel2 border border-line", className)}>
      {midia ? <img src={urlMidia(midia, "jpg")} alt="" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
        : <div className="absolute inset-0 grid place-items-center text-dim"><Play size={22} /></div>}
      {dur ? <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 text-[10px] tabular">0:{String(dur).padStart(2, "0")}</span> : null}
    </div>
  );
}

export function Player({ midia, onTime, refCb, className }: { midia?: string; onTime?: (t: number) => void; refCb?: (v: HTMLVideoElement | null) => void; className?: string }) {
  if (!midia) return <div className={clsx("aspect-[9/16] rounded-xl bg-panel2 border border-line grid place-items-center text-dim text-sm", className)}>sem vídeo ainda</div>;
  return (
    <video ref={refCb} key={midia} src={urlMidia(midia, "mp4")} poster={urlMidia(midia, "jpg")} controls playsInline
      onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime)}
      className={clsx("aspect-[9/16] w-full rounded-xl bg-black border border-line object-cover", className)} />
  );
}

export function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }}
      className="inline-flex items-center gap-1 text-[11px] text-mute hover:text-ink" title="Copiar">
      {ok ? <Check size={13} className="text-ok" /> : <Copy size={13} />}{label}
    </button>
  );
}

/** Prévia do anúncio no feed do Instagram */
export function AdPreview({ a, midia, idx = 0 }: { a: Anuncio; midia?: string; idx?: number }) {
  const [mais, setMais] = useState(false);
  const txt = a.principal[idx] ?? a.principal[0];
  const corte = txt.length > 125 && !mais;
  return (
    <div className="w-full max-w-[340px] rounded-xl overflow-hidden bg-white text-black text-[13px] shadow-xl">
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="size-7 rounded-full bg-gradient-to-tr from-amber-400 to-pink-500 p-[2px]"><div className="size-full rounded-full bg-neutral-800" /></div>
        <div className="leading-tight"><div className="font-semibold text-[12px]">criador.demo</div><div className="text-[10px] text-neutral-500">Patrocinado</div></div>
      </div>
      <div className="relative aspect-[4/5] bg-black overflow-hidden">
        {midia && <img src={urlMidia(midia, "jpg")} alt="" className="absolute inset-0 size-full object-cover" />}
      </div>
      <div className="flex items-center justify-between px-3 py-2 bg-[#f2f6fa] border-b border-neutral-200">
        <div className="leading-tight min-w-0"><div className="font-semibold truncate">{a.titulos[0]}</div><div className="text-[11px] text-neutral-500 truncate">{a.descricoes[0]}</div></div>
        <span className="ml-2 shrink-0 rounded-md bg-neutral-200 px-2.5 py-1 text-[12px] font-semibold">{a.botao}</span>
      </div>
      <div className="flex gap-3 px-3 pt-2 text-neutral-800"><Heart size={20} /><MessageCircle size={20} /><Send size={20} /><Bookmark size={20} className="ml-auto" /></div>
      <div className="px-3 py-2 whitespace-pre-line">
        <span className="font-semibold">criador.demo </span>
        {corte ? txt.slice(0, 125) : txt}
        {corte && <button onClick={() => setMais(true)} className="text-neutral-500">… mais</button>}
      </div>
    </div>
  );
}

export function textoPacote(c: Criativo) {
  const a = c.anuncio;
  if (!a) return "";
  const L = (t: string, xs: string[]) => xs.map((x, i) => `${t} ${i + 1}:\n${x}`).join("\n\n");
  return [`NOME DO ANÚNCIO: ${c.nome}`, `utm_content: ${c.codigo}`, `BOTÃO: ${a.botao}`, `LINK: ${a.link}`, "",
    L("TEXTO PRINCIPAL", a.principal), "", L("TÍTULO", a.titulos), "", L("DESCRIÇÃO", a.descricoes), "",
    "ARQUIVOS: 9x16 e 4x5 (CTA-WEB / CTA-FRONT), capa.jpg, legenda.srt"].join("\n");
}

export function BaixarPacote({ c }: { c: Criativo }) {
  return (
    <button disabled={!c.anuncio}
      onClick={() => { const b = new Blob([textoPacote(c)], { type: "text/plain;charset=utf-8" }); const u = URL.createObjectURL(b);
        const l = document.createElement("a"); l.href = u; l.download = `${c.codigo.replace(/[\[\]]/g, "")}_anuncio.txt`; l.click(); URL.revokeObjectURL(u); }}
      className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 h-9 text-sm font-medium bg-acc text-bg hover:bg-acc2 disabled:opacity-40">
      <Download size={15} /> Baixar pacote
    </button>
  );
}
