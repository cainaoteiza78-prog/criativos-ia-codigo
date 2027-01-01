"use client";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Clapperboard, DollarSign, PenLine, Trophy } from "lucide-react";
import { useApp, usePode } from "@/lib/store";
import { Badge, Btn, Card, PageHead, StatusBadge } from "@/components/ui";
import { Thumb } from "@/components/midia";

export default function Inicio() {
  const s = useApp(); const pode = usePode();
  const eu = s.perfis.find((p) => p.id === s.usuarioId);
  const pend = s.autorizacoes.filter((a) => a.estado === "pendente");
  const rot = s.roteiros.filter((r) => r.status === "aguardando");
  const rev = s.criativos.filter((c) => c.status === "revisao" && !c.lixeira);
  const erros = s.jobs.filter((j) => j.estado === "erro");
  const val = s.criativos.filter((c) => c.status === "validado" && !c.lixeira);
  const teste = s.criativos.filter((c) => c.status === "em_teste" && !c.lixeira);
  const prontos = s.criativos.filter((c) => c.status === "aprovado" && !c.lixeira);

  const blocos = [
    { href: "/roteiros", icon: PenLine, n: rot.length, t: "roteiros para aprovar", tone: "text-warn" },
    { href: "/revisao", icon: Clapperboard, n: rev.length, t: "vídeos para revisar", tone: "text-warn" },
    { href: "/producao", icon: AlertTriangle, n: erros.length, t: "travados na produção", tone: erros.length ? "text-bad" : "text-mute" },
  ];
  return (
    <>
      <PageHead title={`Olá, ${eu?.nome ?? ""}`} sub="O que precisa de você agora" />
      {pend.length > 0 && (
        <Card className="mb-5 border-warn/40 bg-warn/5 p-4">
          <div className="flex items-center gap-2 text-sm font-medium mb-3"><DollarSign size={16} className="text-warn" /> Gasto de API esperando autorização</div>
          <div className="space-y-2">
            {pend.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-panel border border-line px-3 py-2.5">
                <div className="flex-1 min-w-48"><div className="text-sm">{a.descricao}</div><div className="text-[11px] text-dim">lote {a.lote} · pedido {a.quando}</div></div>
                <div className="text-lg font-semibold tabular">US$ {a.custo_usd.toFixed(2)}</div>
                {pode("autorizar_gasto") ? (
                  <div className="flex gap-2"><Btn v="ghost" onClick={() => s.autorizar(a.id, false)}>Recusar</Btn><Btn v="pri" onClick={() => s.autorizar(a.id, true)}>Autorizar US$ {a.custo_usd.toFixed(2)}</Btn></div>
                ) : <Badge tone="warn">aguardando o admin</Badge>}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-dim mt-2">Cada autorização vale só para aquele lote. Saldo do mês depois dela: US$ {(s.gastoMes + pend[0].custo_usd).toFixed(2)} de {s.config.tetoMes}.</p>
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-3 mb-6">
        {blocos.map((b) => (
          <Link key={b.href} href={b.href}>
            <Card className="p-4 hover:border-acc/50 transition flex items-center gap-4">
              <b.icon className={b.tone} size={22} />
              <div className="flex-1"><div className="text-2xl font-semibold tabular">{b.n}</div><div className="text-xs text-mute">{b.t}</div></div>
              <ArrowRight size={16} className="text-dim" />
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3"><h2 className="font-medium text-sm">Funil de criativos</h2><Link href="/biblioteca" className="text-xs text-acc2">Biblioteca →</Link></div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-5">
            {[["Roteiros", rot.length], ["Na esteira", s.jobs.filter((j) => j.etapa !== "pronto").length], ["Prontos p/ subir", prontos.length], ["Em teste", teste.length], ["Validados", val.length]].map(([t, n]) => (
              <div key={t} className="rounded-lg bg-bg border border-line p-3"><div className="text-xl font-semibold tabular">{n}</div><div className="text-[11px] text-mute">{t}</div></div>
            ))}
          </div>
          <h3 className="text-xs text-mute mb-2">Validados mais recentes</h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {val.slice(0, 6).map((c) => (
              <Link key={c.id} href={`/biblioteca?c=${c.id}`} className="group">
                <Thumb midia={c.midia} dur={c.duracao_s} />
                <div className="mt-1 text-[11px] truncate group-hover:text-acc2">{c.nome}</div>
              </Link>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="font-medium text-sm mb-3 flex items-center gap-2"><Trophy size={15} className="text-ok" /> Em teste: lance as métricas</h2>
          <div className="space-y-2">
            {teste.slice(0, 6).map((c) => (
              <Link key={c.id} href="/em-teste" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-panel2">
                <Thumb midia={c.midia} className="w-8 shrink-0" />
                <div className="flex-1 min-w-0 text-xs truncate">{c.nome}</div>
                {c.metricas?.mql != null ? <Badge tone="acc">{c.metricas.mql} MQL</Badge> : <StatusBadge s={c.status} />}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
