import { serverExecutionDisabled } from "@/lib/serverGate";
// Produção real: cada criativo autorizado vira work/plataforma/fila/<id>/job.json e a fila (scripts/fila_producao.py)
// roda um por vez com produzir_criativo.py --pode (voz e lipsync no Modal, edição no PC).
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const RAIZ = path.resolve(process.cwd(), ".portfolio-fixture");
const FILA = path.join(RAIZ, "queue");
const ler = (f: string) => { try { return JSON.parse(fs.readFileSync(f, "utf-8")); } catch { return null; } };
const grava = (f: string, d: unknown) => fs.writeFileSync(f, JSON.stringify(d, null, 1), "utf-8");
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

function ligarFila() {
  let beat = 0; try { beat = Number(fs.readFileSync(path.join(FILA, ".runner.beat"), "utf-8")); } catch {}
  if (Date.now() / 1000 - beat < 20) return;
  const p = spawn("python", [path.join(RAIZ, "disabled/pipeline-placeholder.py")], { cwd: RAIZ, detached: true, stdio: "ignore", windowsHide: true });
  p.unref();
}

/** Lista o estado de todos os criativos da fila. */
export async function GET() {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  if (process.env.VERCEL) return NextResponse.json({ itens: [], pausada: null, online: true });
  fs.mkdirSync(FILA, { recursive: true });
  const itens = fs.readdirSync(FILA, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => {
    const st = ler(path.join(FILA, d.name, "status.json")) ?? {};
    let log = ""; try { log = fs.readFileSync(path.join(FILA, d.name, "log.txt"), "utf-8").split("\n").slice(-8).join("\n"); } catch {}
    return { id: d.name, ...st, log };
  });
  let pausada: string | null = null; try { pausada = fs.readFileSync(path.join(FILA, ".pausada"), "utf-8"); } catch {}
  return NextResponse.json({ itens, pausada });
}

/** Põe criativos AUTORIZADOS na fila. body: { jobs: [{id, nome, formato_edicao, pergunta, falas}] } */
export async function POST(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  if (process.env.VERCEL) return NextResponse.json({ erro: "Na versão online a produção não roda: ela roda no PC do Cainã." }, { status: 503 });
  const { jobs } = await req.json();
  fs.mkdirSync(FILA, { recursive: true });
  for (const j of jobs as { id: string; nome: string; custo?: number; formato_edicao: string; pergunta?: string; falas: string[] }[]) {
    const d = path.join(FILA, j.id); fs.mkdirSync(d, { recursive: true });
    const formato = /caixa/i.test(j.formato_edicao) && j.pergunta ? "caixa" : "prof";
    grava(path.join(d, "job.json"), { nome: `pl_${slug(j.nome)}_${j.id}`, custo: j.custo ?? 1.2, formato, pergunta: j.pergunta ?? "", copy: j.falas.map((f) => f.trim()).join("| ") + "|" });
    const st = ler(path.join(d, "status.json"));
    if (!st || st.estado === "erro") grava(path.join(d, "status.json"), { estado: "fila", etapa: "voz", criado: Date.now() / 1000 });
  }
  try { fs.unlinkSync(path.join(FILA, ".pausada")); } catch {}
  ligarFila();
  return NextResponse.json({ ok: true });
}

/** Tira um criativo da fila (só se não estiver rodando). */
export async function DELETE(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[\w-]+$/.test(id)) return NextResponse.json({ erro: "id inválido" }, { status: 400 });
  const d = path.join(FILA, id), st = ler(path.join(d, "status.json"));
  if (st?.estado === "rodando") return NextResponse.json({ erro: "Esse criativo está sendo gerado agora; espere terminar." }, { status: 409 });
  fs.rmSync(d, { recursive: true, force: true });
  return NextResponse.json({ ok: true });
}
