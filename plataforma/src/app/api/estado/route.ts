import { serverExecutionDisabled } from "@/lib/serverGate";
// Estado compartilhado da plataforma (roteiros, esteira, revisão, biblioteca, config) em work/plataforma/estado.json.
// Todo mundo que entra vê o mesmo. Controle simples de versão: quem salva com versão velha recebe 409 + a versão atual.
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const ARQ = path.resolve(process.cwd(), ".portfolio-fixture/state.json");
type Salvo = { rev: number; estado: Record<string, unknown> | null; quando?: string };
const ler = (): Salvo => { try { return JSON.parse(fs.readFileSync(ARQ, "utf-8")); } catch { return { rev: 0, estado: null }; } };

export async function GET(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const desde = Number(new URL(req.url).searchParams.get("desde") ?? -1);
  const s = ler();
  return NextResponse.json(s.rev === desde ? { rev: s.rev, igual: true } : s);
}

export async function PUT(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const { rev, estado } = await req.json();
  const s = ler();
  if (s.estado && rev !== s.rev) return NextResponse.json(s, { status: 409 });
  const novo: Salvo = { rev: s.rev + 1, estado, quando: new Date().toISOString() };
  fs.mkdirSync(path.dirname(ARQ), { recursive: true });
  const tmp = ARQ + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(novo), "utf-8"); fs.renameSync(tmp, ARQ);
  return NextResponse.json({ rev: novo.rev });
}
