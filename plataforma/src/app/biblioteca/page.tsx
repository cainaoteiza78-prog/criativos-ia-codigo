"use client";
import clsx from "clsx";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Folder, FolderOpen, FolderPlus, Grid3x3, List, Pencil, Search, Trash2 } from "lucide-react";
import { useApp, usePode, useVisivel, STATUS_LABEL } from "@/lib/store";
import type { Criativo } from "@/lib/types";
import { Btn, Card, Empty, Field, Modal, PageHead, StatusBadge, inputCls, selCls } from "@/components/ui";
import { Thumb } from "@/components/midia";
import { Ficha } from "@/components/Ficha";

type No = { nome: string; path: string; filhos: No[]; n: number };
function arvore(paths: string[], contagem: Record<string, number>): No[] {
  const raiz: No = { nome: "", path: "", filhos: [], n: 0 };
  for (const p of [...new Set(paths)].sort()) {
    let cur = raiz; const partes = p.split("/");
    partes.forEach((nome, i) => {
      const path = partes.slice(0, i + 1).join("/");
      let f = cur.filhos.find((x) => x.nome === nome);
      if (!f) { f = { nome, path, filhos: [], n: 0 }; cur.filhos.push(f); }
      cur = f;
    });
  }
  const conta = (n: No): number => (n.n = Object.entries(contagem).filter(([k]) => k === n.path || k.startsWith(n.path + "/")).reduce((a, [, v]) => a + v, 0), n.filhos.forEach(conta), n.n);
  raiz.filhos.forEach(conta);
  return raiz.filhos;
}

export default function Page() { return <Suspense><Biblioteca /></Suspense>; }

function Biblioteca() {
  const s = useApp(); const pode = usePode(); const vis = useVisivel(); const qs = useSearchParams();
  const [pasta, setPasta] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [formato, setFormato] = useState("");
  const [modo, setModo] = useState<"grade" | "lista">("grade");
  const [aberta, setAberta] = useState<string | null>(qs.get("c"));
  const [sel, setSel] = useState<string[]>([]);
  const [novaPasta, setNovaPasta] = useState<null | "nova" | "renomear">(null);
  const [nome, setNome] = useState("");
  const [abertos, setAbertos] = useState<string[]>(["WEB", "EMP"]);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const lixo = pasta === "__lixeira";

  const vivos = s.criativos.filter((c) => !c.lixeira && vis(c.funil));
  const contagem = useMemo(() => vivos.reduce<Record<string, number>>((a, c) => ((a[c.pasta] = (a[c.pasta] ?? 0) + 1), a), {}), [vivos]);
  const nos = useMemo(() => arvore([...vivos.map((c) => c.pasta), ...s.pastasExtra], contagem), [vivos, s.pastasExtra, contagem]);
  const lista = (lixo ? s.criativos.filter((c) => c.lixeira) : vivos.filter((c) => !pasta || c.pasta === pasta || c.pasta.startsWith(pasta + "/")))
    .filter((c) => !status || c.status === status).filter((c) => !formato || c.formato_edicao === formato)
    .filter((c) => !q || (c.nome + " " + c.transcricao + " " + c.cenario).toLowerCase().includes(q.toLowerCase()));
  const [ultimaFicha, setUltimaFicha] = useState<string | null>(qs.get("c"));
  if (aberta && aberta !== ultimaFicha) setUltimaFicha(aberta);
  const ficha = s.criativos.find((c) => c.id === ultimaFicha);
  const podeOrg = pode("organizar_pastas");
  const soltar = (path: string) => { if (arrastando && podeOrg) { s.mover(sel.includes(arrastando) ? sel : [arrastando], path); setSel([]); } setArrastando(null); };

  const NoArvore = ({ n, nivel }: { n: No; nivel: number }) => {
    const open = abertos.includes(n.path) || q !== "";
    return (
      <div>
        <div onDragOver={(e) => e.preventDefault()} onDrop={() => soltar(n.path)}
          className={clsx("group flex items-center gap-1 rounded-md pr-2 py-1 text-sm cursor-pointer", pasta === n.path ? "bg-panel2 text-ink" : "text-mute hover:bg-panel2/60 hover:text-ink", arrastando && "outline-dashed outline-1 outline-line")}
          style={{ paddingLeft: 6 + nivel * 14 }} onClick={() => setPasta(n.path)}>
          <button onClick={(e) => { e.stopPropagation(); setAbertos(open ? abertos.filter((x) => x !== n.path) : [...abertos, n.path]); }} className={clsx("text-dim", !n.filhos.length && "invisible")}>
            <ChevronRight size={13} className={clsx("transition", open && "rotate-90")} /></button>
          {pasta === n.path ? <FolderOpen size={14} /> : <Folder size={14} />}
          <span className="flex-1 truncate">{n.nome}</span><span className="text-[11px] text-dim tabular">{n.n || ""}</span>
        </div>
        {open && n.filhos.map((f) => <NoArvore key={f.path} n={f} nivel={nivel + 1} />)}
      </div>
    );
  };

  return (
    <>
      <PageHead title="Biblioteca" sub={lixo ? "Lixeira" : pasta ? pasta.split("/").join(" › ") : "Todos os criativos"}>
        {podeOrg && !lixo && <>
          <Btn onClick={() => { setNome(pasta ? pasta + "/" : ""); setNovaPasta("nova"); }}><FolderPlus size={15} /> Nova pasta</Btn>
          {pasta && <Btn v="ghost" onClick={() => { setNome(pasta); setNovaPasta("renomear"); }}><Pencil size={14} /> Renomear</Btn>}
        </>}
      </PageHead>
      <div className="grid gap-5 md:grid-cols-[230px_1fr]">
        <select className={clsx(inputCls, "md:hidden")} value={pasta} onChange={(e) => setPasta(e.target.value)}>
          <option value="">Todas as pastas ({vivos.length})</option>
          {[...new Set([...vivos.map((c) => c.pasta), ...s.pastasExtra].flatMap((p) => p.split("/").map((_, i, a) => a.slice(0, i + 1).join("/"))))].sort().map((p) => <option key={p} value={p}>{"  ".repeat(p.split("/").length - 1)}{p.split("/").pop()} ({vivos.filter((c) => c.pasta === p || c.pasta.startsWith(p + "/")).length})</option>)}
          <option value="__lixeira">Lixeira</option>
        </select>
        <Card className="hidden md:block p-2 h-fit md:sticky md:top-6 max-h-[80vh] overflow-auto">
          <div onClick={() => setPasta("")} onDragOver={(e) => e.preventDefault()} className={clsx("flex items-center gap-2 rounded-md px-2 py-1 text-sm cursor-pointer", pasta === "" ? "bg-panel2" : "text-mute hover:text-ink")}>
            <Grid3x3 size={14} /> Todos <span className="ml-auto text-[11px] text-dim">{vivos.length}</span></div>
          {nos.map((n) => <NoArvore key={n.path} n={n} nivel={0} />)}
          <div onClick={() => setPasta("__lixeira")} className={clsx("mt-2 border-t border-line pt-2 flex items-center gap-2 rounded-md px-2 py-1 text-sm cursor-pointer", lixo ? "bg-panel2" : "text-mute hover:text-ink")}>
            <Trash2 size={14} /> Lixeira <span className="ml-auto text-[11px] text-dim">{s.criativos.filter((c) => c.lixeira).length || ""}</span></div>
        </Card>
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2 mb-4">
            <div className="relative flex-1 min-w-48"><Search size={15} className="absolute left-3 top-2.5 text-dim" />
              <input className={clsx(inputCls, "pl-9")} placeholder="Buscar por nome, fala ou cenário" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select className={selCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todos os status</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <select className={selCls} value={formato} onChange={(e) => setFormato(e.target.value)}>
              <option value="">Todos os formatos</option>{["CAIXA", "TELA DIVIDIDA", "PROF", "DIRETO", "CASE"].map((f) => <option key={f}>{f}</option>)}</select>
            <div className="flex rounded-lg border border-line overflow-hidden">
              <button onClick={() => setModo("grade")} className={clsx("px-2.5", modo === "grade" ? "bg-panel2" : "text-mute")} aria-label="Grade"><Grid3x3 size={15} /></button>
              <button onClick={() => setModo("lista")} className={clsx("px-2.5", modo === "lista" ? "bg-panel2" : "text-mute")} aria-label="Lista"><List size={15} /></button>
            </div>
          </div>
          {sel.length > 0 && podeOrg && (
            <Card className="mb-3 p-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="px-2">{sel.length} selecionado(s) · arraste para uma pasta, ou</span>
              <select className={clsx(selCls, "h-8 py-0")} defaultValue="" onChange={(e) => { if (e.target.value) { s.mover(sel, e.target.value); setSel([]); } }}>
                <option value="">mover para…</option>{[...new Set([...vivos.map((c) => c.pasta), ...s.pastasExtra])].sort().map((p) => <option key={p}>{p}</option>)}</select>
              <Btn v="ghost" className="h-8" onClick={() => setSel([])}>Limpar</Btn>
            </Card>
          )}
          {!lista.length ? <Empty>{lixo ? "Lixeira vazia." : "Nenhum criativo aqui. Arraste criativos para esta pasta."}</Empty> : modo === "grade" ? (
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {lista.map((c) => <Item key={c.id} c={c} sel={sel.includes(c.id)} podeOrg={podeOrg} onSel={(v) => setSel(v ? [...sel, c.id] : sel.filter((x) => x !== c.id))}
                onOpen={() => setAberta(c.id)} onDrag={() => setArrastando(c.id)} />)}
            </div>
          ) : (
            <Card className="divide-y divide-line">
              {lista.map((c) => (
                <div key={c.id} draggable={podeOrg} onDragStart={() => setArrastando(c.id)} onClick={() => setAberta(c.id)} className="flex items-center gap-3 p-2 cursor-pointer hover:bg-panel2/50">
                  {podeOrg && <input type="checkbox" checked={sel.includes(c.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => setSel(e.target.checked ? [...sel, c.id] : sel.filter((x) => x !== c.id))} className="accent-[#7fa8c2]" />}
                  <Thumb midia={c.midia} className="w-8 shrink-0" />
                  <div className="flex-1 min-w-0"><div className="font-mono text-sm truncate">{c.nome}</div><div className="text-[11px] text-dim truncate">{c.pasta} · {c.cenario}</div></div>
                  <span className="hidden sm:block text-[11px] text-mute">{c.duracao_s}s</span><StatusBadge s={c.status} />
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
      {ficha && <Ficha c={ficha} open={!!aberta} onClose={() => setAberta(null)} />}
      <Modal open={!!novaPasta} onClose={() => setNovaPasta(null)} title={novaPasta === "nova" ? "Nova pasta" : "Renomear pasta"}>
        <Field label="Caminho" hint="use / para criar dentro de outra pasta. Ex.: Black 2026/Melhores ganchos">
          <input autoFocus className={inputCls} value={nome} onChange={(e) => setNome(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 mt-4"><Btn v="ghost" onClick={() => setNovaPasta(null)}>Cancelar</Btn>
          <Btn v="pri" disabled={!nome.trim() || nome.endsWith("/")} onClick={() => {
            const p = nome.trim().replace(/\/+$/, "");
            if (novaPasta === "nova") s.criarPasta(p); else s.renomearPasta(pasta, p);
            setPasta(p); setAbertos([...abertos, ...p.split("/").map((_, i, a) => a.slice(0, i + 1).join("/"))]); setNovaPasta(null);
          }}>Salvar</Btn></div>
      </Modal>
    </>
  );
}

function Item({ c, sel, onSel, onOpen, onDrag, podeOrg }: { c: Criativo; sel: boolean; onSel: (v: boolean) => void; onOpen: () => void; onDrag: () => void; podeOrg: boolean }) {
  return (
    <div draggable={podeOrg} onDragStart={onDrag} className="group relative cursor-pointer" onClick={onOpen}>
      <Thumb midia={c.midia} dur={c.duracao_s} className={clsx("transition duration-300 group-hover:border-acc/60 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:shadow-black/40", sel && "ring-2 ring-acc")} />
      {podeOrg && <input type="checkbox" checked={sel} onClick={(e) => e.stopPropagation()} onChange={(e) => onSel(e.target.checked)}
        className={clsx("absolute top-2 left-2 size-4 accent-[#7fa8c2]", !sel && "opacity-0 group-hover:opacity-100")} />}
      <div className="absolute top-2 right-2"><StatusBadge s={c.status} /></div>
      <div className="mt-1.5 font-mono text-[12px] leading-tight truncate">{c.nome}</div>
      <div className="text-[10px] text-dim truncate">{c.cenario}</div>
    </div>
  );
}
