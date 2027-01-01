"use client";
// Liga o estado do navegador (zustand) ao estado compartilhado do servidor (/api/estado).
// Carrega ao abrir, salva cada mudança (com 0,7 s de espera) e busca mudanças de outras pessoas a cada 8 s.
import { useApp } from "./store";

const CHAVES = ["perfis", "criativos", "roteiros", "jobs", "autorizacoes", "naoFazer", "pastasExtra", "gastoMes", "config", "importados"] as const;
type Dados = Record<(typeof CHAVES)[number], unknown>;
const pegar = (): Dados => { const s = useApp.getState() as unknown as Dados; return Object.fromEntries(CHAVES.map((k) => [k, s[k]])) as Dados; };

let rev = 0, aplicando = false, pendente: ReturnType<typeof setTimeout> | null = null, ultimo = "";

function aplicar(estado: Dados) {
  aplicando = true; useApp.setState(estado as never); ultimo = JSON.stringify(pegar()); aplicando = false;
}

async function salvar() {
  pendente = null;
  const dados = pegar(), txt = JSON.stringify(dados); if (txt === ultimo) return;
  const r = await fetch("/api/estado", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rev, estado: dados }) }).catch(() => null);
  if (!r) return;
  const d = await r.json();
  if (r.status === 409) { rev = d.rev; aplicar(d.estado); useApp.setState({ toast: "Outra pessoa mexeu ao mesmo tempo: a tela foi atualizada, refaça a última ação." }); return; }
  if (r.ok) { rev = d.rev; ultimo = txt; }
}

export async function iniciarSincronia() {
  const r = await fetch("/api/estado").catch(() => null); if (!r?.ok) return () => {};
  const d = await r.json(); rev = d.rev;
  if (d.estado) aplicar(d.estado); else { ultimo = ""; await salvar(); }   // 1ª vez: sobe o que já estava neste navegador
  const off = useApp.subscribe(() => { if (aplicando) return; if (pendente) clearTimeout(pendente); pendente = setTimeout(salvar, 700); });
  const t = setInterval(async () => {
    if (pendente) return;
    const q = await fetch(`/api/estado?desde=${rev}`).catch(() => null); if (!q?.ok) return;
    const n = await q.json(); if (!n.igual && n.estado && n.rev > rev) { rev = n.rev; aplicar(n.estado); }
  }, 8000);
  return () => { off(); clearInterval(t); };
}
