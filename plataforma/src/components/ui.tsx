"use client";
import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import type { Criativo } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/store";

export function Btn({ v = "sec", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: "pri" | "sec" | "ok" | "bad" | "ghost" }) {
  return (
    <button
      {...p}
      className={clsx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 h-9 text-sm font-medium transition active:scale-[.96] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap",
        v === "pri" && "bg-acc text-bg hover:bg-acc2",
        v === "sec" && "bg-panel2 border border-line hover:border-acc/60",
        v === "ok" && "bg-ok/15 text-ok border border-ok/40 hover:bg-ok/25",
        v === "bad" && "bg-bad/10 text-bad border border-bad/40 hover:bg-bad/20",
        v === "ghost" && "text-mute hover:text-ink hover:bg-panel2",
        className,
      )}
    />
  );
}

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={clsx("rounded-xl border border-line bg-panel", className)}>{children}</div>;
}

export function Badge({ tone = "mute", children, className }: { tone?: "mute" | "acc" | "ok" | "bad" | "warn"; children: ReactNode; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border whitespace-nowrap",
      tone === "mute" && "border-line text-mute", tone === "acc" && "border-acc/40 text-acc2 bg-acc/10",
      tone === "ok" && "border-ok/40 text-ok bg-ok/10", tone === "bad" && "border-bad/40 text-bad bg-bad/10",
      tone === "warn" && "border-warn/40 text-warn bg-warn/10", className)}>{children}</span>
  );
}

export function StatusBadge({ s }: { s: Criativo["status"] }) {
  const tone = ({ validado: "ok", nao_validou: "mute", reprovado: "bad", revisao: "warn", em_teste: "acc", aprovado: "acc", producao: "mute" } as const)[s];
  return <Badge tone={tone}>{s === "validado" && "✓ "}{STATUS_LABEL[s]}</Badge>;
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="text-sm text-mute mt-0.5">{sub}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const SAIDA_MS = 580;
/** Mantém montado durante a animação de saída. */
export function useSaida(open: boolean, ms = SAIDA_MS) {
  const [montado, setMontado] = useState(open);
  const [saindo, setSaindo] = useState(false);
  useEffect(() => {
    if (open) { setMontado(true); setSaindo(false); return; }
    if (!montado) return;
    setSaindo(true);
    const t = setTimeout(() => { setMontado(false); setSaindo(false); }, ms);
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return { montado, saindo };
}

/** Popup: abre "puxado" de baixo; fecha sugado por um buraco negro. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const { montado, saindo } = useSaida(open);
  const ultimo = useRef({ title, children });
  if (open) ultimo.current = { title, children };   // durante a saída mostra o último conteúdo (não pisca vazio)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!montado || typeof document === "undefined") return null;
  return createPortal(
    <div className={clsx("fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6 overflow-hidden", saindo ? "anim-fundo-out bg-black/80" : "anim-fundo-in bg-black/60")}
      onClick={saindo ? undefined : onClose}>
      {saindo && <><div className="vortice" /><div className="singularidade" /></>}
      <div onClick={(e) => e.stopPropagation()}
        className={clsx("relative w-full bg-panel border border-line rounded-t-2xl md:rounded-2xl max-h-[92vh] overflow-auto shadow-2xl shadow-black/60",
          wide ? "md:max-w-4xl" : "md:max-w-lg", saindo ? "anim-buraco" : "anim-puxar")}>
        <div className="sticky top-0 z-10 bg-panel flex items-center justify-between px-5 py-3 border-b border-line">
          <div className="md:hidden absolute left-1/2 -translate-x-1/2 top-1.5 h-1 w-10 rounded-full bg-line" />
          <h2 className="font-semibold">{ultimo.current.title}</h2>
          <button onClick={onClose} className="text-mute hover:text-ink hover:rotate-90 transition" aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="p-5">{ultimo.current.children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-mute mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-dim mt-1">{hint}</span>}
    </label>
  );
}
export const inputCls = "w-full rounded-lg bg-bg border border-line px-3 py-2 text-sm outline-none focus:border-acc/70";
export const selCls = "rounded-lg bg-bg border border-line px-3 py-2 text-sm outline-none focus:border-acc/70";

export function Chips<T extends string>({ opts, value, onChange, multi }: { opts: { id: T; label: string }[]; value: T[]; onChange: (v: T[]) => void; multi?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map((o) => {
        const on = value.includes(o.id);
        return (
          <button key={o.id} type="button" onClick={() => onChange(multi ? (on ? value.filter((x) => x !== o.id) : [...value, o.id]) : [o.id])}
            className={clsx("rounded-full border px-3 py-1 text-xs transition active:scale-90", on ? "border-acc bg-acc/15 text-acc2" : "border-line text-mute hover:text-ink")}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Abas internas: indicador desliza até a aba ativa e o conteúdo entra vindo do lado da aba escolhida. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; n?: number }[]; value: T; onChange: (t: T) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ l: number; w: number } | null>(null);
  const antes = useRef(value);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-aba="${value}"]`);
    if (el) setBar({ l: el.offsetLeft, w: el.offsetWidth });
    if (antes.current !== value && ref.current) {
      const ids = tabs.map((t) => t.id); const dx = ids.indexOf(value) > ids.indexOf(antes.current) ? 24 : -24;
      let sib = ref.current.nextElementSibling as HTMLElement | null;
      while (sib) { sib.animate([{ opacity: 0, transform: `translateX(${dx}px)`, filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }); sib = sib.nextElementSibling as HTMLElement | null; }
    }
    antes.current = value;
  }, [value, tabs.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="relative flex gap-1 border-b border-line mb-4 overflow-x-auto">
      {tabs.map((t) => (
        <button key={t.id} data-aba={t.id} onClick={() => onChange(t.id)}
          className={clsx("px-3 py-2 text-sm whitespace-nowrap transition-colors", value === t.id ? "text-ink" : "text-mute hover:text-ink")}>
          {t.label}{t.n != null && <span className="ml-1.5 text-[11px] text-dim">{t.n}</span>}
        </button>
      ))}
      {bar && <span className="absolute bottom-0 h-0.5 rounded-full bg-acc transition-all duration-300 ease-[cubic-bezier(.2,.9,.3,1.2)]" style={{ left: bar.l, width: bar.w }} />}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-mute">{children}</div>;
}
