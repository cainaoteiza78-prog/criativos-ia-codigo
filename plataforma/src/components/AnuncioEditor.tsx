"use client";
import clsx from "clsx";
import type { Anuncio } from "@/lib/types";
import { CopyBtn } from "./midia";
import { inputCls } from "./ui";

const LIM = { principal: 125, titulos: 40, descricoes: 30 } as const;
const NOMES = { principal: ["Curta", "Média", "Longa"], titulos: ["Título 1", "Título 2", "Título 3"], descricoes: ["Descrição 1", "Descrição 2"] };
export const BOTOES = ["Saiba mais", "Inscreva-se", "Candidatar-se", "Enviar mensagem", "Ver perfil", "Cadastre-se", "Baixar"];

export function AnuncioEditor({ a, onChange, ro, compacto }: { a: Anuncio; onChange?: (a: Anuncio) => void; ro?: boolean; compacto?: boolean }) {
  const set = (k: keyof typeof LIM, i: number, v: string) => onChange?.({ ...a, [k]: a[k].map((x, j) => (j === i ? v : x)) });
  return (
    <div className="space-y-4">
      {(Object.keys(LIM) as (keyof typeof LIM)[]).map((k) => (
        <div key={k}>
          <div className="text-xs font-medium text-mute mb-1.5">
            {k === "principal" ? "Texto principal" : k === "titulos" ? "Títulos" : "Descrições"}
            <span className="text-dim font-normal"> · {k === "principal" ? "o Meta corta em ~125 caracteres: o gancho vem antes" : `até ~${LIM[k]} caracteres`}</span>
          </div>
          <div className={clsx("grid gap-2", k !== "principal" && !compacto && "md:grid-cols-3")}>
            {a[k].map((v, i) => {
              const n = k === "principal" ? (v.split("\n")[0] ?? "").length : v.length;
              const over = k !== "principal" ? v.length > LIM[k] : false;
              return (
                <div key={i} className="rounded-lg border border-line bg-bg">
                  <div className="flex items-center justify-between px-2.5 pt-1.5 text-[10px] text-dim">
                    <span>{NOMES[k][i]}</span>
                    <span className="flex items-center gap-2"><span className={clsx("tabular", over && "text-warn")}>{v.length}{k !== "principal" && `/${LIM[k]}`}</span><CopyBtn text={v} /></span>
                  </div>
                  {ro ? <p className="px-2.5 pb-2 pt-1 text-sm whitespace-pre-line">{v}</p> : (
                    <textarea value={v} onChange={(e) => set(k, i, e.target.value)} rows={k === "principal" ? (i === 2 ? 5 : 3) : 1}
                      className="w-full resize-y bg-transparent px-2.5 pb-2 pt-1 text-sm outline-none" />
                  )}
                  {k === "principal" && n > 125 && i === 0 && <div className="px-2.5 pb-1.5 text-[10px] text-warn">1ª linha passa de 125: o fim fica escondido no “… mais”</div>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="grid gap-2 md:grid-cols-[180px_1fr]">
        <div>
          <div className="text-xs font-medium text-mute mb-1.5">Botão</div>
          {ro ? <div className="text-sm">{a.botao}</div> : (
            <select value={a.botao} onChange={(e) => onChange?.({ ...a, botao: e.target.value })} className={inputCls}>{BOTOES.map((b) => <option key={b}>{b}</option>)}</select>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-mute mb-1.5 flex justify-between">Link com UTM <CopyBtn text={a.link} label="copiar" /></div>
          {ro ? <div className="text-sm font-mono break-all text-acc2">{a.link}</div> : (
            <input value={a.link} onChange={(e) => onChange?.({ ...a, link: e.target.value })} className={clsx(inputCls, "font-mono text-xs")} />
          )}
        </div>
      </div>
    </div>
  );
}
