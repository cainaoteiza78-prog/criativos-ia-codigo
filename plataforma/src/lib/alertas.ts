// Checagens automáticas do roteiro (regras de kb/regras.md). Rodam no navegador, sem custo.
import type { NaoFazer, Roteiro } from "./types";
import { PRODUCAO, segundosFala } from "./mock";

export type Alerta = { tom: "warn" | "bad"; txt: string };
const NUM_OK = [/^1$/, /^2$/, /^3$/, /^4$/, /^5$/];
const palavras = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^\w\s]/g, "").split(/\s+/).filter((w) => w.length > 3);

export function alertasRoteiro(r: Roteiro, naoFazer: NaoFazer[]): Alerta[] {
  const out: Alerta[] = [];
  const texto = (r.falas?.length ? r.falas : [r.gancho, r.corpo, r.cta]).join(" ");
  const seg = Math.round(r.falas?.length ? segundosFala(r.falas) : texto.split(/\s+/).length / 3.7);
  const fin = Math.round(seg / PRODUCAO.aceleracao); // criativo pronto, voz acelerada na edição
  if (fin < PRODUCAO.alvoFinal - 7) out.push({ tom: "warn", txt: `Curto: ~${fin}s no vídeo pronto (alvo ~${PRODUCAO.alvoFinal}s após acelerar ${PRODUCAO.aceleracao}x; ~${seg}s de voz)` });
  if (fin > PRODUCAO.alvoFinal + 8) out.push({ tom: "warn", txt: `Longo: ~${fin}s no vídeo pronto (alvo ~${PRODUCAO.alvoFinal}s após acelerar ${PRODUCAO.aceleracao}x)` });
  // blocos de fala (kb/blocos-de-fala.md)
  if (!r.falas?.length) out.push({ tom: "warn", txt: "Sem blocos de fala: marque | onde cada assunto termina" });
  else {
    if (r.falas.length < 2) out.push({ tom: "warn", txt: "Só 1 bloco de fala: o CTA precisa ser um bloco separado" });
    r.falas.forEach((f, i) => { const s = segundosFala([f]); if (s > 30) out.push({ tom: "warn", txt: `Bloco ${i + 1} longo (~${Math.round(s)}s): uma geração só fica arriscada acima de ~30s` }); });
    const curtos = r.falas.filter((f) => segundosFala([f]) < 2.5).length;
    if (r.tipo !== "lista" && curtos >= 2) out.push({ tom: "warn", txt: "Vários blocos muito curtos: parece frase a frase (junte o que é do mesmo assunto)" });
  }
  if (/(vou|vamos|irei|vai)\s+(fazer|faturar|bater)\s+\d|garantid|dinheiro f[aá]cil|f[oó]rmula m[aá]gica/i.test(texto)) out.push({ tom: "bad", txt: "Promessa ou projeção (proibido)" });
  for (const m of texto.match(/\d[\d.,]*(\s?mil|\s?%)?/g) ?? []) if (!NUM_OK.some((re) => re.test(m))) out.push({ tom: "warn", txt: `Número fora da lista de números reais: "${m.trim()}"` });
  if (!r.ativo) out.push({ tom: "warn", txt: "Sem ativo que filtra no gancho" });
  if (r.formatos_gravacao.includes("caixa") && !/^olha só/i.test((r.falas?.[0] ?? r.gancho))) out.push({ tom: "warn", txt: 'Caixa: o gancho deve abrir com "Olha só. Se você assim como essa pessoa…"' });
  if (r.formatos_gravacao.includes("direto") && /essa pessoa/i.test(r.gancho)) out.push({ tom: "warn", txt: 'Direto: o gancho não cita "essa pessoa"' });
  const pr = new Set(palavras(texto));
  for (const n of naoFazer) {
    if (n.roteiro && n.motivos.some((x) => /Roteiro|promessa/i.test(x))) {
      const qr = [...new Set(palavras(n.roteiro))];
      const parecido = qr.length >= 15 ? qr.filter((w) => pr.has(w)).length / qr.length : 0;
      if (parecido > 0.6) { out.push({ tom: "warn", txt: `Parecido com ${n.criativo}, reprovado por: ${n.obs || n.motivos.join(", ")}` }); continue; }
    }
    const q = palavras(n.obs); if (q.length < 4) continue;
    const comum = q.filter((w) => pr.has(w)).length / q.length;
    if (comum > 0.45) out.push({ tom: "bad", txt: `Parecido com NÃO FAZER: ${n.criativo} (${n.motivos.join(", ")})` });
  }
  return out;
}
