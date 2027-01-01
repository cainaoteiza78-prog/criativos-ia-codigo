"use client";
import { useState } from "react";
import { GitBranch, Pencil, RotateCcw, Trash2, Wand2 } from "lucide-react";
import { useApp, usePode } from "@/lib/store";
import { anuncioRascunho } from "@/lib/mock";
import type { Criativo } from "@/lib/types";
import { Badge, Btn, Modal, StatusBadge, Tabs, inputCls } from "./ui";
import { AnuncioEditor } from "./AnuncioEditor";
import { BaixarPacote, CopyBtn, Player, Thumb } from "./midia";

export function Ficha({ c, onClose, open = true }: { c: Criativo; onClose: () => void; open?: boolean }) {
  const s = useApp(); const pode = usePode();
  const [aba, setAba] = useState<"info" | "anuncio" | "fala" | "historico">("info");
  const [renom, setRenom] = useState(false); const [nome, setNome] = useState(c.nome);
  const [editAd, setEditAd] = useState(false);
  const pai = c.pai ? s.criativos.find((x) => x.codigo === c.pai) : undefined;
  const filhos = s.criativos.filter((x) => x.pai === c.codigo);
  const irmaos = s.criativos.filter((x) => x.codigo === c.codigo && x.id !== c.id);
  const filhosRot = s.roteiros.filter((r) => r.pai === c.codigo);
  const fr = c.transcricao.split(/(?<=[.?!])\s/);

  return (
    <Modal open={open} onClose={onClose} title={c.nome} wide>
      <div className="grid gap-5 md:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <Player midia={c.midia} />
          <div className="flex flex-wrap gap-2"><StatusBadge s={c.status} /><Badge tone="acc">{c.formato_edicao}</Badge><Badge>{c.funil}</Badge><Badge>{c.leva}</Badge></div>
          <BaixarPacote c={c} />
          {!c.anuncio && <p className="text-[11px] text-dim">Sem pacote do anúncio ainda. Crie o texto na aba Anúncio.</p>}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {renom ? <><input autoFocus className={inputCls} value={nome} onChange={(e) => setNome(e.target.value)} />
              <Btn v="pri" onClick={() => { s.editarCriativo(c.id, { nome }); setRenom(false); }}>Salvar</Btn></>
              : <><span className="font-mono font-semibold">{c.nome}</span>{pode("organizar_pastas") && <button onClick={() => setRenom(true)} className="text-mute hover:text-ink"><Pencil size={13} /></button>}</>}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-mute mb-3">utm_content: <span className="font-mono">{c.codigo}</span><CopyBtn text={c.codigo} /> · pasta: {c.pasta}</div>
          <Tabs value={aba} onChange={setAba} tabs={[{ id: "info", label: "Ficha" }, { id: "anuncio", label: "Anúncio" }, { id: "fala", label: "Roteiro / fala" }, { id: "historico", label: "Histórico" }]} />
          {aba === "info" && (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
                {[["Gravação", c.formato_gravacao], ["Cenário", c.cenario], ["Legenda", c.legenda], ["Duração", `${c.duracao_s}s`], ["Emendas", c.emendas ?? "—"], ["Ritmo", c.palavras_por_s ? `${c.palavras_por_s} pal/s` : "—"], ["Base", c.base ?? "gravação real"], ["CTA", c.cta ?? "—"], ["Origem", c.origem]].map(([k, v]) => (
                  <div key={k as string}><dt className="text-[11px] text-dim">{k}</dt><dd className="truncate" title={String(v)}>{v || "—"}</dd></div>
                ))}
              </dl>
              {c.edicao_obs && c.edicao_obs !== "—" && <p className="text-xs text-mute">Edição: {c.edicao_obs}</p>}
              {c.metricas && <div className="rounded-lg bg-bg border border-line p-3 text-xs flex flex-wrap gap-4">
                {(["gasto", "leads", "mql", "faturamento"] as const).map((k) => <span key={k}>{k}: <b className="tabular">{c.metricas?.[k] ?? "—"}</b></span>)}</div>}
              <div>
                <h4 className="text-xs text-mute mb-2 flex items-center gap-1.5"><GitBranch size={13} /> Árvore genealógica</h4>
                <div className="space-y-1.5 text-xs">
                  {c.pai && <div>↑ veio de <b className="font-mono">{c.pai}</b> {pai && <StatusBadge s={pai.status} />}</div>}
                  <div className="font-mono text-acc2">● {c.codigo} (este)</div>
                  {irmaos.map((x) => <div key={x.id} className="pl-4 text-mute">↔ mesma fala, outra edição: <span className="font-mono">{x.nome}</span></div>)}
                  {filhos.map((x) => <div key={x.id} className="pl-4">↓ variação <span className="font-mono">{x.nome}</span> <StatusBadge s={x.status} /></div>)}
                  {filhosRot.map((r) => <div key={r.id} className="pl-4 text-mute">↓ roteiro filho <span className="font-mono">{r.codigo}</span> ({r.status})</div>)}
                  {!c.pai && !filhos.length && !irmaos.length && !filhosRot.length && <div className="text-dim">sem parentes</div>}
                </div>
              </div>
            </div>
          )}
          {aba === "anuncio" && (c.anuncio ? <>
            {pode("aprovar_video") && <div className="flex justify-end mb-2"><Btn v="ghost" className="h-8" onClick={() => setEditAd(!editAd)}>{editAd ? "Concluir" : "Editar"}</Btn></div>}
            <AnuncioEditor a={c.anuncio} ro={!editAd} onChange={(a) => s.editarAnuncio(c.id, a)} compacto />
          </> : (
            <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-mute space-y-3">
              <p>Este criativo veio do Drive, sem texto de anúncio salvo.</p>
              <Btn v="pri" onClick={() => s.editarAnuncio(c.id, anuncioRascunho(c.funil, c.codigo, fr.slice(0, 2).join(" "), fr.slice(2, 6).join(" ")))}>
                <Wand2 size={15} /> Criar rascunho a partir da fala</Btn>
              <p className="text-[11px] text-dim">Rascunho local, sem IA e sem custo. Revise antes de subir.</p>
            </div>
          ))}
          {aba === "fala" && <p className="text-sm leading-relaxed text-mute">{c.transcricao || "—"}</p>}
          {aba === "historico" && <div className="space-y-2">{(c.historico ?? []).slice().reverse().map((h, i) => (
            <div key={i} className="text-xs flex gap-3"><span className="text-dim tabular w-28 shrink-0">{h.quando}</span><span className="text-mute w-20 shrink-0">{h.quem}</span><span>{h.o_que}</span></div>))}</div>}
          <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-line">
            {pode("criar_lote") && c.status === "validado" && <Btn onClick={() => { s.gerarVariacoes(c.id, ["Outro formato de edição"]); onClose(); }}><Wand2 size={14} /> Duplicar como variação</Btn>}
            {pode("organizar_pastas") && (c.lixeira
              ? <Btn onClick={() => s.lixeira(c.id, false)}><RotateCcw size={14} /> Restaurar</Btn>
              : <Btn v="bad" onClick={() => { s.lixeira(c.id, true); onClose(); }}><Trash2 size={14} /> Lixeira</Btn>)}
          </div>
        </div>
      </div>
    </Modal>
  );
}
export { Thumb };
