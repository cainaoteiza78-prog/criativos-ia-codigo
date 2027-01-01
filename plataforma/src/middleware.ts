import { serverExecutionDisabled } from "@/lib/serverGate";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, tokenEsperado } from "@/lib/sessao";

export function middleware(req: NextRequest) {
  if (serverExecutionDisabled()) return NextResponse.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  if (req.cookies.get(COOKIE)?.value === tokenEsperado()) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ erro: "faça login" }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = "/login"; url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!login|api/login|_next/|favicon.ico|manifest.webmanifest).*)"],
};
