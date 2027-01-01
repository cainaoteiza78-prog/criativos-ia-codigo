import { serverExecutionDisabled } from "@/lib/serverGate";
// Login simples (1 usuário, credenciais em .env.local). O cookie guarda só um hash, nunca a senha.
import { createHash } from "node:crypto";

export const COOKIE = "portfolio_session";
export const tokenEsperado = () =>
  { if (serverExecutionDisabled() || !process.env.PLATAFORMA_USUARIO || !process.env.PLATAFORMA_SENHA || !process.env.PLATAFORMA_SEGREDO) throw new Error("PORTFOLIO_AUTH_UNCONFIGURED"); return createHash("sha256").update(`${process.env.PLATAFORMA_USUARIO}:${process.env.PLATAFORMA_SENHA}:${process.env.PLATAFORMA_SEGREDO}`).digest("hex"); };
