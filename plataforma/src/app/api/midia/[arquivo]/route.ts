import { serverExecutionDisabled } from "@/lib/serverGate";
// Serve os vídeos e capas gerados pela fila (work/plataforma/videos), com suporte a Range para o player.
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";

export const runtime = "nodejs";
const DIR = path.resolve(process.cwd(), ".portfolio-fixture/media");

export async function GET(req: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  if (serverExecutionDisabled()) return Response.json({ erro: "PORTFOLIO_SERVER_DISABLED" }, { status: 503 });

  const { arquivo } = await params;
  if (!/^[\w-]+\.(mp4|jpg)$/.test(arquivo)) return new Response("não encontrado", { status: 404 });
  const f = path.join(DIR, arquivo);
  if (!fs.existsSync(f)) return new Response("não encontrado", { status: 404 });
  const tam = fs.statSync(f).size, tipo = arquivo.endsWith(".mp4") ? "video/mp4" : "image/jpeg";
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range && tipo === "video/mp4") {
    const ini = range[1] ? +range[1] : 0, fim = range[2] ? Math.min(+range[2], tam - 1) : tam - 1;
    const st = fs.createReadStream(f, { start: ini, end: fim });
    return new Response(Readable.toWeb(st) as ReadableStream, { status: 206, headers: {
      "Content-Type": tipo, "Content-Length": String(fim - ini + 1), "Content-Range": `bytes ${ini}-${fim}/${tam}`, "Accept-Ranges": "bytes" } });
  }
  return new Response(fs.readFileSync(f), { headers: { "Content-Type": tipo, "Content-Length": String(tam), "Accept-Ranges": "bytes" } });
}
