"use client";
import clsx from "clsx";
import { useMemo, useState } from "react";
import { Send } from "lucide-react";
import { useApp, usePode } from "@/lib/store";
import { COMBOS, CORPOS, FUNIS, HOOKS } from "@/lib/mock";
import type { Funil } from "@/lib/types";
import { Badge, Btn, Card, Chips, PageHead, selCls } from "@/components/ui";
import { SemPermissao } from "@/components/Shell";

export default function Frankenstein() {
  const s = useApp(); const pode = usePode();
  const [icp, setIcp] = useState<string[]>(["02", "03", "04"]);
  const [soVal, setSoVal] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [funil, setFunil] = useState<Funil>("WEB");
  const levas = s.roteiros.map((x) => +x.leva.slice(1)).concat(s.criativos.map((c) => +c.leva.slice(1)));
  const [leva, setLeva] = useState(`L${Math.max(...levas) + 1}`);
  const [hover, setHover] = useState<{ h: string; c: string } | null>(null);

  const hooks = HOOKS.filter((h) => icp.includes(h.icp) && (!soVal || h.status === "validado"));
  const testados = useMemo(() => {
    const m: Record<string, { nome: string; validou: boolean }> = {};
    for (const cb of COMBOS) {
      const cod = cb.criativo.replace("[WEB|EMP]", "[WEB]");
      const cr = s.criativos.find((c) => c.codigo === cod);
      m[`${cb.hook}|${cb.corpo}`] = { nome: cb.criativo, validou: cr?.status === "validado" };
    }
    for (const r of s.roteiros) if (r.hookId && r.corpoId) m[`${r.hookId}|${r.corpoId}`] ??= { nome: r.codigo + " (roteiro)", validou: false };
    return m;
  }, [s.criativos, s.roteiros]);
  const nota = (hIcp: string, hLeva: string, cId: string) => {
    const c = CORPOS.find((x) => x.id === cId)!;
    let n = 1;
    if (!c.combina_com || c.combina_com.includes(hIcp)) n += 2; else n -= 1;
    if (c.leva === hLeva) n += 1;
    if (c.status === "validado") n += 1;
    return Math.max(0, Math.min(5, n));
  };
  if (!pode("criar_lote")) return <SemPermissao o_que="montar roteiros" />;
  const hk = hover && HOOKS.find((h) => h.id === hover.h), cp = hover && CORPOS.find((c) => c.id === hover.c);

  return (
    <>
      <PageHead title="Frankenstein" sub="Ganchos × corpos que já validaram. Marque as combinações novas e mande para aprovação.">
        <select className={selCls} value={funil} onChange={(e) => setFunil(e.target.value as Funil)}>{FUNIS.map((f) => <option key={f.id} value={f.id}>{f.id}</option>)}</select>
        <input className={clsx(selCls, "w-20")} value={leva} onChange={(e) => setLeva(e.target.value.toUpperCase())} />
        <Btn v="pri" disabled={!sel.length} onClick={() => { s.enviarFrankenstein(sel.map((x) => { const [hook, corpo] = x.split("|"); return { hook, corpo }; }), funil, leva); setSel([]); }}>
          <Send size={15} /> Mandar {sel.length || ""} para Roteiros
        </Btn>
      </PageHead>
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <Chips multi value={icp} onChange={setIcp} opts={[{ id: "02", label: "ICP-02" }, { id: "03", label: "ICP-03" }, { id: "04", label: "ICP-04" }]} />
        <label className="flex items-center gap-2 text-xs text-mute"><input type="checkbox" checked={soVal} onChange={(e) => setSoVal(e.target.checked)} className="accent-[#7fa8c2]" /> só ganchos validados</label>
        <div className="flex items-center gap-3 text-[11px] text-mute ml-auto">
          <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-ok" />já existe e validou</span>
          <span className="flex items-center gap-1"><i className="size-2.5 rounded-full bg-dim" />já testado</span>
          <span>●●● compatibilidade</span>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <Card className="overflow-auto">
          <table className="text-xs border-separate border-spacing-0">
            <thead className="sticky top-0 z-10 bg-panel">
              <tr>
                <th className="sticky left-0 bg-panel text-left font-medium text-mute p-2 min-w-56">Gancho ↓ / Corpo →</th>
                {CORPOS.map((c) => <th key={c.id} className="p-2 font-medium text-left align-bottom min-w-28" title={c.angulo}><div className="font-mono">{c.id}</div><div className="font-normal text-dim line-clamp-2">{c.angulo}</div></th>)}
              </tr>
            </thead>
            <tbody>
              {hooks.map((h) => (
                <tr key={h.id}>
                  <td className="sticky left-0 bg-panel p-2 border-t border-line">
                    <div className="flex items-center gap-1.5"><span className="font-mono font-semibold">{h.id}</span><Badge>ICP-{h.icp}</Badge>{h.status === "validado" && <Badge tone="ok">✓</Badge>}</div>
                    <div className="text-dim line-clamp-1 max-w-64">{h.tema}</div>
                  </td>
                  {CORPOS.map((c) => {
                    const k = `${h.id}|${c.id}`, t = testados[k], on = sel.includes(k), n = nota(h.icp, h.leva, c.id);
                    return (
                      <td key={c.id} className="border-t border-l border-line p-1">
                        <button onMouseEnter={() => setHover({ h: h.id, c: c.id })} disabled={!!t}
                          onClick={() => setSel(on ? sel.filter((x) => x !== k) : [...sel, k])}
                          className={clsx("w-full h-12 rounded-md flex flex-col items-center justify-center gap-0.5 transition",
                            t ? "bg-panel2 cursor-default" : on ? "bg-acc/25 ring-1 ring-acc" : "hover:bg-panel2")}>
                          {t ? <><i className={clsx("size-2.5 rounded-full", t.validou ? "bg-ok" : "bg-dim")} /><span className="text-[9px] text-dim truncate max-w-24">{t.nome.replace("[WEB|EMP]", "")}</span></>
                            : <span className={clsx("tracking-tighter", n >= 4 ? "text-ok" : n >= 3 ? "text-acc2" : "text-dim")}>{"●".repeat(n)}{"○".repeat(5 - n)}</span>}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="p-4 self-start xl:sticky xl:top-6 text-sm space-y-3">
          {!hk || !cp ? <p className="text-mute text-xs">Passe o mouse numa célula para ler o gancho e o corpo juntos.</p> : <>
            <div><div className="text-[10px] uppercase tracking-wider text-dim mb-1">{hk.id} · {hk.tema}</div>
              {hk.pergunta_caixinha && <p className="text-xs rounded bg-black/40 px-2 py-1 mb-1">❓ {hk.pergunta_caixinha}</p>}<p>{hk.fala}</p></div>
            <div><div className="text-[10px] uppercase tracking-wider text-dim mb-1">{cp.id} · {cp.angulo}</div><p className="text-mute">{cp.fala}</p></div>
          </>}
        </Card>
      </div>
    </>
  );
}
