import { serverExecutionDisabled } from "@/lib/serverGate";
// Roteiros reais.
// GET  -> roteiros escritos pelo Claude Code em roteiros/plataforma/*.json (grátis; é só pedir no terminal)
// POST -> gera um lote com a Claude API (GASTA; só é chamado depois do "Autorizar" na plataforma e só se houver
//         ANTHROPIC_API_KEY no .env.local). Sem retry: no 1º erro de saldo/chave, para (regra do CLAUDE.md).
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
const RAIZ = path.resolve(process.cwd(), ".portfolio-fixture");
const IMPORT = path.join(RAIZ, "imports-primary");
const IMPORT2 = path.join(RAIZ, "imports-secondary");   // volume do servidor: dá para soltar roteiros sem reimplantar
const MODELO = "portfolio-placeholder-model", US_IN = 0 / 1e6, US_OUT = 0 / 1e6;
const ler = (f: string) => { try { return fs.readFileSync(path.join(RAIZ, f), "utf-8"); } catch { return ""; } };

export type RoteiroBruto = { tipo: string; icp: string; ativo: string; pergunta: string | null; falas: string[]; arquivo?: string };

export async function GET() {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  if (process.env.VERCEL) return NextResponse.json({ roteiros: [], temChave: !!process.env.ANTHROPIC_API_KEY });
  fs.mkdirSync(IMPORT, { recursive: true });
  const out: (RoteiroBruto & { chave: string; leva?: string; funil?: string })[] = [];
  fs.mkdirSync(IMPORT2, { recursive: true });
  const arqs = [IMPORT, IMPORT2].flatMap((dir) => fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort().map((x) => [dir, x] as const));
  for (const [dir, f] of arqs) {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8"));
      const lista = Array.isArray(d) ? d : d.roteiros ?? [];
      lista.forEach((r: RoteiroBruto & { leva?: string; funil?: string }, i: number) => {
        if (Array.isArray(r.falas) && r.falas.length >= 2) out.push({ ...r, leva: r.leva ?? d.leva, funil: r.funil ?? d.funil, chave: `${f}#${i}`, arquivo: f });
      });
    } catch { /* arquivo inválido: ignora */ }
  }
  return NextResponse.json({ roteiros: out, temChave: !!process.env.ANTHROPIC_API_KEY });
}

export async function POST(req: Request) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ erro: " Exemplo fictício 1. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. " }, { status: 400 });
  const { n, icp, tipos, funil, leva, naoFazer } = await req.json();
  const kb = ["fixtures/item-01.md", "fixtures/item-02.md", "fixtures/item-03.md", "fixtures/item-04.md"].map((f) => `### ${f}\n${ler(f)}`).join("\n\n");
  const exemplos = fs.readdirSync(path.join(RAIZ, "fixtures/item-05")).map((f) => `### ${f}\n${ler(`fixtures/item-06${f}`)}`).join("\n\n");
  const nao = [ler("fixtures/item-07.jsonl"), ...((naoFazer as string[] | undefined) ?? [])].filter(Boolean).join("\n");
  const system = ` Exemplo fictício 2. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${kb} Exemplo fictício 3. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${exemplos} Exemplo fictício 4. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${nao ? ` Exemplo fictício 5. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${nao} Exemplo fictício 6. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ` : ""} Exemplo fictício 7. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. `;
  const user = ` Exemplo fictício 8. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${n} Exemplo fictício 9. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${funil} Exemplo fictício 10. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${icp === "todos" ? "variado (02, 03 e 04)" : icp} Exemplo fictício 11. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. ${(tipos?.length ? tipos : ["caixa"]).join(", ")} Exemplo fictício 12. Gere JSON com campos tipo, icp, ativo, pergunta, falas, arquivo. Use somente fixtures neutras. `;
  try {
    const client = new Anthropic();
    const msg = await client.messages.stream({ model: MODELO, max_tokens: 32000, output_config: { effort: "medium" }, system, messages: [{ role: "user", content: user }] } as Anthropic.MessageStreamParams).finalMessage();
    const custo = +(msg.usage.input_tokens * US_IN + msg.usage.output_tokens * US_OUT).toFixed(3);
    fs.appendFileSync(path.join(RAIZ, "fixtures/item-08.md"), `- ${new Date().toLocaleDateString("pt-BR")} plataforma roteiros ${funil} ${leva} (${n}× ${MODELO}, ${msg.usage.input_tokens}fixtures/item-09${msg.usage.output_tokens} out): ~US$ ${custo}\n`);
    const txt = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const json = txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1);
    const roteiros = (JSON.parse(json) as RoteiroBruto[]).filter((r) => Array.isArray(r.falas) && r.falas.length >= 2);
    return NextResponse.json({ roteiros, custo });
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ erro: `Claude API falhou (não tentei de novo): ${m.slice(0, 300)}` }, { status: 502 });
  }
}
