import { serverExecutionDisabled } from "@/lib/serverGate";
import { NextResponse } from "next/server";
import { COOKIE, tokenEsperado } from "@/lib/sessao";

export async function POST(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const { usuario, senha } = await req.json().catch(() => ({}));
  const ok = String(usuario ?? "").trim().toLowerCase() === String(process.env.PLATAFORMA_USUARIO).toLowerCase() && senha === process.env.PLATAFORMA_SENHA;
  if (!ok) return NextResponse.json({ erro: "Usuário ou senha incorretos" }, { status: 401 });
  const r = NextResponse.json({ ok: true });
  r.cookies.set(COOKIE, tokenEsperado(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return r;
}

export async function DELETE() {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const r = NextResponse.json({ ok: true });
  r.cookies.delete(COOKIE);
  return r;
}
