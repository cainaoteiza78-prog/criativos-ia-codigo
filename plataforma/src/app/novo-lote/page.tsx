"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { CUSTO, custoCriativo, useApp, usePode } from "@/lib/store";
import { FORMATOS_EDICAO, FORMATOS_GRAVACAO, FUNIS, ICPS, TIPOS_COPY } from "@/lib/mock";
import type { Funil, Roteiro } from "@/lib/types";
import { Btn, Card, Chips, Field, Modal, PageHead, inputCls } from "@/components/ui";
import { SemPermissao } from "@/components/Shell";

export default function NovoLote() {
  const s = useApp(); const pode = usePode(); const r = useRouter();
  const levas = s.roteiros.map((x) => +x.leva.slice(1)).concat(s.criativos.map((c) => +c.leva.slice(1)));
  const [funil, setFunil] = useState<Funil>("WEB");
  const [icp, setIcp] = useState("03");
  const [leva, setLeva] = useState(`L${Math.max(...levas) + 1}`);
  const [n, setN] = useState(12);
  const [origem, setOrigem] = useState<Roteiro["origem"]>("novo");
  const [grav, setGrav] = useState<string[]>(["caixa", "direto"]);
  const [ed, setEd] = useState<string[]>(["CAIXA", "TELA DIVIDIDA"]);
  const [ctas, setCtas] = useState<string[]>(["WEB", "EMP"]);
  const [temChave, setTemChave] = useState<boolean | null>(null);
  useEffect(() => { fetch("/api/roteiros").then((r) => r.json()).then((d) => setTemChave(!!d.temChave)).catch(() => {}); }, []);
  const [tipos, setTipos] = useState<string[]>(TIPOS_COPY.map((t) => t.id));
  const [obs, setObs] = useState("");
  const [conf, setConf] = useState(false);
  if (!pode("criar_lote")) return <SemPermissao o_que="criar lotes" />;

  // copy nova: 1 criativo por roteiro, no formato do tipo de copy; Frankenstein/variação: × formatos de edição
  const criativos = origem === "novo" ? n : n * ed.length;
  const custoRot = n * CUSTO.roteiro, custoProd = criativos * custoCriativo();
  return (
    <>
      <PageHead title="Novo lote" sub="Tudo começa aqui: escolha para quem, quantos e em quais formatos" />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="p-5 space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Funil"><select className={inputCls} value={funil} onChange={(e) => setFunil(e.target.value as Funil)}>{FUNIS.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></Field>
            <Field label="ICP"><select className={inputCls} value={icp} onChange={(e) => setIcp(e.target.value)}>{ICPS.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></Field>
            <Field label="Leva" hint="sugerida: a próxima livre"><input className={inputCls} value={leva} onChange={(e) => setLeva(e.target.value.toUpperCase())} /></Field>
          </div>
          <Field label="Origem dos roteiros">
            <Chips value={[origem]} onChange={(v) => setOrigem(v[0])} opts={[{ id: "novo", label: "100% novos" }, { id: "frankenstein", label: "Frankenstein (blocos validados)" }, { id: "variacao", label: "Variações de um validado" }]} />
          </Field>
          <Field label={`Quantidade de roteiros: ${n}`}><input type="range" min={1} max={30} value={n} onChange={(e) => setN(+e.target.value)} className="w-full accent-[#7fa8c2]" /></Field>
          {origem === "novo" && <Field label="Tipos de copy" hint="o lote alterna entre os tipos marcados; cada copy já vem com | nos fechamentos de fala (kb/blocos-de-fala.md)">
            <Chips multi value={tipos} onChange={setTipos} opts={TIPOS_COPY.map((t) => ({ id: t.id, label: t.nome }))} />
          </Field>}
          <Field label="Formatos de gravação" hint="a IA adapta cada roteiro (ex.: caixa cria a pergunta da caixinha e tira a pergunta da fala)">
            <Chips multi value={grav} onChange={setGrav} opts={FORMATOS_GRAVACAO.map((f) => ({ id: f, label: f }))} />
          </Field>
          <Field label="Formatos de edição" hint="cada formato vira um criativo separado"><Chips multi value={ed} onChange={setEd} opts={FORMATOS_EDICAO.map((f) => ({ id: f, label: f }))} /></Field>
          <Field label="CTAs (cada vídeo sai uma vez por CTA)"><Chips multi value={ctas} onChange={setCtas} opts={[{ id: "WEB", label: "CTA WEB" }, { id: "EMP", label: "CTA FRONT" }]} /></Field>
          <Field label="Direção extra (opcional)" hint="ex.: tema Black Friday, evitar falar de tráfego, cenário novo">
            <textarea className={inputCls} rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
          </Field>
        </Card>
        <div className="space-y-3 lg:sticky lg:top-6 self-start">
          <Card className="p-4 space-y-2 text-sm">
            <h3 className="font-medium mb-1">Resumo</h3>
            <Row k="Roteiros" v={n} /><Row k="Criativos (× formatos de edição)" v={criativos} /><Row k="Exportações (× CTAs)" v={criativos * ctas.length} />
            <div className="border-t border-line my-2" />
            <Row k="Agora: roteiros + textos do anúncio" v={`US$ ${custoRot.toFixed(2)}`} />
            <Row k="Depois, se aprovar todos: voz + lipsync" v={`≈ US$ ${custoProd.toFixed(2)}`} dim />
            <p className="text-[11px] text-dim">≈ US$ 0,95 por minuto de vídeo (voz ~0,10 + lipsync ~0,85), ~72 s de voz por criativo (~60 s no vídeo pronto, após acelerar 1,2x) ≈ US$ 1,15.</p>
            <p className="text-[11px] text-dim pt-1">Nada é cobrado agora. O pedido vai para autorização. A produção pede outra autorização depois que você aprovar os roteiros.</p>
            {temChave === false && <p className="text-[11px] text-warn pt-1">Simulador indisponível.</p>}
          </Card>
          <Btn v="pri" className="w-full h-11" disabled={!grav.length || !ed.length || !ctas.length || (origem === "novo" && !tipos.length)} onClick={() => setConf(true)}>
            <Sparkles size={16} /> Gerar {n} roteiros (≈ US$ {custoRot.toFixed(2)})
          </Btn>
        </div>
      </div>
      <Modal open={conf} onClose={() => setConf(false)} title="Confirmar gasto">
        <p className="text-sm mb-4">Gerar <b>{n} roteiros</b> {origem} para <b>ICP-{icp}</b> · {funil} {leva}, com os textos do anúncio.</p>
        <div className="rounded-lg bg-bg border border-line p-3 text-sm mb-4 flex justify-between"><span>Custo estimado (Claude)</span><b className="tabular">US$ {custoRot.toFixed(2)}</b></div>
        <div className="flex justify-end gap-2">
          <Btn v="ghost" onClick={() => setConf(false)}>Cancelar</Btn>
          <Btn v="pri" onClick={() => { s.pedirLote({ funil, icp, leva, n, origem, formatos_edicao: ed, formatos_gravacao: grav, tipos }); r.push("/"); }}>Pedir autorização</Btn>
        </div>
      </Modal>
    </>
  );
}
function Row({ k, v, dim }: { k: string; v: string | number; dim?: boolean }) {
  return <div className={`flex justify-between gap-3 ${dim ? "text-mute" : ""}`}><span>{k}</span><span className="tabular font-medium">{v}</span></div>;
}
