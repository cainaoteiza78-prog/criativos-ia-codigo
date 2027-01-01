"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, Clapperboard, Factory, FlaskConical, FolderTree, Home, LayoutGrid, LogOut, MoreHorizontal, PenLine, Puzzle, Settings, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { iniciarSincronia } from "@/lib/sincronia";
import { useSaida } from "./ui";

const NAV = [
  { href: "/", label: "Início", icon: Home, grupo: "" },
  { href: "/novo-lote", label: "Novo lote", icon: Sparkles, grupo: "Criação" },
  { href: "/roteiros", label: "Roteiros", icon: PenLine, grupo: "Criação", badge: "roteiros" },
  { href: "/frankenstein", label: "Frankenstein", icon: Puzzle, grupo: "Criação" },
  { href: "/producao", label: "Produção", icon: Factory, grupo: "Criação", badge: "producao" },
  { href: "/revisao", label: "Revisão", icon: Clapperboard, grupo: "Criação", badge: "revisao" },
  { href: "/em-teste", label: "Em teste", icon: FlaskConical, grupo: "Resultado" },
  { href: "/biblioteca", label: "Biblioteca", icon: FolderTree, grupo: "Gestão" },
  { href: "/conhecimento", label: "Conhecimento", icon: BookOpen, grupo: "Gestão" },
  { href: "/config", label: "Configurações", icon: Settings, grupo: "Gestão" },
] as const;
const MOBILE = ["/", "/roteiros", "/revisao", "/biblioteca"];

export function Shell({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(false);
  const [carregado, setCarregado] = useState(false);
  useEffect(() => setPronto(true), []);
  const path = usePathname();
  const s = useApp();
  const [mais, setMais] = useState(false);
  const sheet = useSaida(mais);
  const navRef = useRef<HTMLElement>(null);
  const [ind, setInd] = useState<{ t: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>("a[data-ativo='1']");
    setInd(el ? { t: el.offsetTop, h: el.offsetHeight } : null);
  }, [path, pronto]);
  useEffect(() => { setMais(false); }, [path]);
  useEffect(() => { if (s.toast) { const t = setTimeout(() => s.avisar(undefined), 3200); return () => clearTimeout(t); } }, [s.toast, s]);
  // produção real: acompanha a fila do PC; roteiros novos escritos pelo Claude Code entram sozinhos
  const naLogin = path === "/login";
  useEffect(() => {
    if (naLogin) return;
    let vivo = true, parar: () => void = () => {}, a: ReturnType<typeof setInterval> | undefined, b: ReturnType<typeof setInterval> | undefined;
    const ciclo = async () => {
      try {
        const st = useApp.getState();
        if (st.jobs.some((j) => j.estado === "fila" || j.estado === "rodando")) {
          const r = await fetch("/api/producao"); if (r.ok && vivo) useApp.getState().sincronizarProducao((await r.json()).itens);
        }
      } catch { /* servidor reiniciando */ }
    };
    const importar = async () => { try { const r = await fetch("/api/roteiros"); if (r.ok && vivo) useApp.getState().importarRoteiros((await r.json()).roteiros); } catch {} };
    // 1º carrega o estado compartilhado do servidor; depois acompanha fila e roteiros
    iniciarSincronia().then((p) => {
      parar = p; if (!vivo) { p(); return; }
      setCarregado(true); ciclo(); importar(); a = setInterval(ciclo, 5000); b = setInterval(importar, 30000);
    });
    return () => { vivo = false; parar(); clearInterval(a); clearInterval(b); };
  }, [naLogin]);
  if (naLogin) return <main className="px-4">{children}</main>;
  if (!pronto || !carregado) return <div className="min-h-screen grid place-items-center text-xs text-dim">carregando…</div>;
  const sair = async () => { await fetch("/api/login", { method: "DELETE" }); location.href = "/login"; };

  const n: Record<string, number> = {
    roteiros: s.roteiros.filter((r) => r.status === "aguardando").length,
    revisao: s.criativos.filter((c) => c.status === "revisao" && !c.lixeira).length,
    producao: s.jobs.filter((j) => j.estado === "erro" || j.estado === "aguardando_autorizacao").length,
  };
  const ativo = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const pct = Math.min(100, (s.gastoMes / s.config.tetoMes) * 100);
  const eu = s.perfis.find((p) => p.id === s.usuarioId);

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-line bg-panel/60 h-screen sticky top-0">
        <div className="px-5 py-4 flex items-center gap-2">
          <div className="size-7 rounded-lg bg-acc/20 border border-acc/40 grid place-items-center"><LayoutGrid size={15} className="text-acc2" /></div>
          <div className="leading-tight"><div className="text-sm font-semibold">Criativos Demo</div><div className="text-[11px] text-dim">geração e gestão</div></div>
        </div>
        <nav ref={navRef} className="relative flex-1 overflow-y-auto px-3 pb-3">
          {ind && <span className="absolute left-3 right-3 rounded-lg bg-panel2 transition-all duration-300 ease-[cubic-bezier(.2,.9,.3,1.15)]" style={{ top: ind.t, height: ind.h }}><span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-acc" /></span>}
          {NAV.map((it, i) => (
            <div key={it.href}>
              {it.grupo && it.grupo !== NAV[i - 1]?.grupo && <div className="px-2 pt-4 pb-1 text-[10px] uppercase tracking-wider text-dim">{it.grupo}</div>}
              <Link href={it.href} data-ativo={ativo(it.href) ? "1" : "0"} className={clsx("relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors", ativo(it.href) ? "text-ink" : "text-mute hover:text-ink hover:bg-panel2/40")}>
                <it.icon size={16} /> <span className="flex-1">{it.label}</span>
                {"badge" in it && n[it.badge] > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-warn/20 text-warn text-[11px] grid place-items-center tabular">{n[it.badge]}</span>}
              </Link>
            </div>
          ))}
        </nav>
        <div className="p-4 border-t border-line space-y-3">
          <div>
            <div className="flex justify-between text-[11px] text-mute mb-1"><span>Gasto de API no mês</span><span className="tabular">US$ {s.gastoMes.toFixed(2)} / {s.config.tetoMes}</span></div>
            <div className="h-1.5 rounded-full bg-line overflow-hidden"><div className={clsx("h-full", pct > 80 ? "bg-warn" : "bg-acc")} style={{ width: `${pct}%` }} /></div>
          </div>
          <button onClick={sair} className="w-full flex items-center justify-between rounded-lg border border-line px-2 py-1.5 text-xs text-mute hover:text-ink"><span>{eu?.nome}</span><span className="flex items-center gap-1"><LogOut size={12} /> Sair</span></button>
        </div>
      </aside>

      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-12 border-b border-line bg-bg/90 backdrop-blur">
        <span className="text-sm font-semibold">Criativos Demo</span>
        <span className="text-[11px] text-mute tabular">{eu?.nome} · US$ {s.gastoMes.toFixed(2)}</span>
      </header>

      <main className="flex-1 min-w-0 px-4 md:px-8 py-5 md:py-7 pb-24 md:pb-10 max-w-[1400px]">
        {process.env.NEXT_PUBLIC_SO_VISUALIZAR && <div className="mb-4 rounded-lg border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-warn">Versão online para visualizar e compartilhar. A produção dos vídeos roda só no PC do Cainã, e o que você mexe aqui fica só neste navegador.</div>}<div key={path} className="anim-pagina">{children}</div></main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t border-line bg-panel/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        {NAV.filter((it) => MOBILE.includes(it.href)).map((it) => (
          <Link key={it.href} href={it.href} className={clsx("relative flex flex-col items-center gap-0.5 py-2 text-[10px] transition-colors", ativo(it.href) ? "text-acc2" : "text-mute")}>
            <it.icon size={20} className={clsx("transition-transform duration-300", ativo(it.href) && "-translate-y-0.5 scale-110")} />{it.label}
            <span className={clsx("absolute top-0 h-0.5 rounded-full bg-acc transition-all duration-300", ativo(it.href) ? "w-8 opacity-100" : "w-0 opacity-0")} />
            {"badge" in it && n[it.badge] > 0 && <span className="absolute top-1 right-[22%] min-w-4 h-4 px-1 rounded-full bg-warn text-bg text-[10px] grid place-items-center">{n[it.badge]}</span>}
          </Link>
        ))}
        <button onClick={() => setMais(!mais)} className="flex flex-col items-center gap-0.5 py-2 text-[10px] text-mute"><MoreHorizontal size={20} />Mais</button>
      </nav>
      {sheet.montado && (
        <div className={clsx("md:hidden fixed inset-0 z-30 overflow-hidden", sheet.saindo ? "anim-fundo-out bg-black/70" : "anim-fundo-in bg-black/50")} onClick={() => setMais(false)}>
          {sheet.saindo && <><div className="vortice" /><div className="singularidade" /></>}
          <div className={clsx("absolute bottom-16 inset-x-3 rounded-2xl border border-line bg-panel p-2 grid grid-cols-3 gap-1", sheet.saindo ? "anim-buraco" : "anim-puxar")} onClick={(e) => e.stopPropagation()}>
            {NAV.filter((it) => !MOBILE.includes(it.href)).map((it) => (
              <Link key={it.href} href={it.href} className="flex flex-col items-center gap-1 rounded-xl py-3 text-xs text-mute hover:bg-panel2"><it.icon size={20} />{it.label}</Link>
            ))}
            <button onClick={sair} className="col-span-3 mt-1 flex items-center justify-center gap-1 rounded-lg border border-line px-2 py-2 text-xs text-mute"><LogOut size={12} /> Sair</button>
          </div>
        </div>
      )}
      {s.toast && <div key={s.toast} className="anim-toast fixed z-50 bottom-20 md:bottom-6 left-1/2 rounded-lg border border-line bg-panel2 px-4 py-2 text-sm shadow-xl shadow-black/50">{s.toast}</div>}
    </div>
  );
}

export function SemPermissao({ o_que }: { o_que: string }) {
  return <div className="rounded-xl border border-line bg-panel p-8 text-center text-sm text-mute">Seu perfil não tem permissão para {o_que}. Peça ao admin.</div>;
}
