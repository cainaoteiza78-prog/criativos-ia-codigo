import type { Anuncio, Autorizacao, Base, Combo, Corpo, Criativo, Cta, Funil, Hook, Job, NaoFazer, Perfil, Roteiro } from "./types";
import { PERMISSOES } from "./types";
export const FUNIS: {id:Funil;nome:string;botao:string;link:string}[] = (["WEB","EMP","FM","APLICACAO","PROFILE"] as Funil[]).map((id,i)=>({id,nome:["Webinar / Imersão","Material educativo","Curso demonstrativo","Aplicação direta","Visita ao perfil"][i],botao:"Saiba mais",link:"#demo"}));
export const ICPS=[{id:"02",nome:"ICP-02 – iniciantes"},{id:"03",nome:"ICP-03 – negócios em atividade"},{id:"04",nome:"ICP-04 – operação madura"}];
export const FORMATOS_GRAVACAO=["caixa","direto","fala-e-faz","palestrinha","diálogo","telepatia","depoimento de aluno"];
export const FORMATOS_EDICAO=["CAIXA","TELA DIVIDIDA","PROF","DIRETO"];
export const TIPOS_COPY=[{id:"caixa",nome:"Caixa (pergunta de seguidor)",abertura:"Olha só. Se você assim como essa pessoa.",gravacao:"caixa" as const,edicao:"CAIXA"},{id:"direta",nome:"Direta (dor na 1ª frase)",abertura:"Identifique um problema.",gravacao:"direto" as const,edicao:"DIRETO"},...["historia","contraintuitiva","lista","autodiagnostico"].map(id=>({id,nome:id,abertura:"Exemplo fictício",gravacao:"direto" as const,edicao:"DIRETO"}))];
const sample=["Você já organizou o seu calendário de comunicação?", "Comece separando suas tarefas por etapa. Confira a descrição e revise o resultado antes de finalizar.", "Conheça a oficina fictícia e veja os exemplos."];
export const COPYS_EXEMPLO=Object.fromEntries(TIPOS_COPY.map(t=>[t.id,{falas:sample,icp:"03",ativo:"calendário",pergunta:null as string|null}]));
export const COPYS_60=Object.fromEntries(TIPOS_COPY.map(t=>[t.id,sample]));
export const HOOKS:Hook[]=Array.from({length:6},(_,i)=>({id:"H"+(i+1),leva:"L1",funil:"WEB",formato_gravacao:i%2?"direto":"caixa",icp:"03",tema:"Organização",status:"validado",fala:sample[0]+" Exemplo "+(i+1),ativo_que_filtra:"calendário"}));
export const CORPOS:Corpo[]=Array.from({length:4},(_,i)=>({id:"BF-"+(i+1),leva:"L1",status:"validado",angulo:"Organização",fala:sample[1]+" Exemplo "+(i+1)}));
export const CTAS:Cta[]=[{id:"CTA-WEB",funil:"WEB",status:"validado",fala:sample[2]},{id:"CTA-FRONT",funil:"EMP",status:"validado",fala:"Explore o material demonstrativo."}];
export const COMBOS:Combo[]=[{criativo:"Demo 01",hook:"H1",corpo:"BF-1",edicao:"DIRETO"}];
export const SPECS={formatos:{direto:{descricao:"Corte simples"},caixa:{descricao:"Pergunta de exemplo"},tela_dividida:{descricao:"Composição ilustrada"}}};
export const utm = (codigo: string) => encodeURIComponent(codigo);
const frases = (t: string) => t.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [t];
export function anuncioRascunho(funil: Funil, codigo: string, gancho: string, corpo: string): Anuncio {
  const f = FUNIS.find((x) => x.id === funil)!;
  const c = frases(corpo);
  const g = gancho.replace(/^Olha só\.\s*/i, "");
  const fecho = funil === "WEB" ? "Veja como funciona a solução de exemplo." : "Conheça o fluxo e explore a demonstração.";
  return {
    principal: [c[0], [c[0], c[1]].filter(Boolean).join(" "), [g, c.slice(0, 2).join(" "), fecho].join("\n\n")],
    titulos: funil === "WEB"
      ? ["Organize suas tarefas com clareza", "Acompanhe cada etapa do projeto", "Experimente um fluxo de exemplo"]
      : ["Compare opções de forma simples", "Registre decisões com facilidade", "Veja os detalhes antes de escolher"],
    descricoes: funil === "WEB" ? ["Acesse a versão demonstrativa", "Dados inteiramente fictícios"] : ["Explore os passos do exemplo", "Conheça a interface de teste"],
    botao: f.botao,
    link: `${f.link}?utm_source=meta&utm_content=${utm(codigo)}`,
    capa: 1,
  };
}
const roteiro=(i:number):Roteiro=>({id:"r"+i,codigo:"[WEB][L1]R0"+i,leva:"L1",funil:"WEB",icp:"03",origem:"novo",ctaId:"CTA-WEB",ativo:"calendário",gancho:sample[0],corpo:sample[1],cta:sample[2],tipo:"direta",falas:sample,formatos_gravacao:["direto"],formatos_edicao:["DIRETO","TELA DIVIDIDA"],anuncio:anuncioRascunho("WEB","demo"+i,sample[0],sample[1]),status:"aguardando",criadoEm:"2026-01-01"});
export const ROTEIROS=[roteiro(1)]; export const ROTEIROS_L9=[roteiro(2)]; export const ROTEIROS_L10=[roteiro(3),roteiro(4)];
export const PRODUCAO={voz:"Simulador local de voz",lipsync:"Simulador local de sincronização",edicao:"Simulação de edição, sem mídia pessoal",conferencia:"Conferência de estado sintético",usPorMin:{voz:0.1,lipsync:0.85},charsPorSeg:20,aceleracao:1.2,alvoFinal:60};
export const segundosFala = (falas: string[]) => falas.join(" ").length / PRODUCAO.charsPorSeg + 0.35 * Math.max(0, falas.length - 1);
export const segundosFinal = (falas: string[]) => segundosFala(falas) / PRODUCAO.aceleracao;
export const BASES:Base[]=[{id:"b1",nome:"Base fictícia 01",cenario:"estúdio ilustrado",resolucao:"1080x1920",duracao:"60s",conferido:"simulado",obs:"Sem mídia real",usos:0}];
export const JOBS:Job[]=[]; export const AUTORIZACOES:Autorizacao[]=[];
export const MODELOS:Record<string,Perfil["permissoes"]>={Admin:Object.keys(PERMISSOES) as Perfil["permissoes"],Aprovador:["ver_biblioteca","aprovar_roteiro","aprovar_video"],Editor:["ver_biblioteca","criar_lote","editar_kb"],Leitura:["ver_biblioteca"]};
export const PERFIS:Perfil[]=[{id:"p1",nome:"Administrador Demo",email:"demo@example.invalid",modelo:"Admin",permissoes:MODELOS.Admin,funis:"todos",ativo:true}];
export const NAO_FAZER:NaoFazer[]=[];
export const CRIATIVOS:Criativo[]=(["revisao","aprovado","em_teste","validado","nao_validou","reprovado"] as const).map((status,i)=>({id:"c"+i,nome:"[WEB][L1]V0"+(i+1)+" DIRETO",codigo:"[WEB][L1]V0"+(i+1),funil:"WEB",leva:"L1",status,formato_gravacao:"direto",formato_edicao:"DIRETO",midia:"demo",duracao_s:8,transcricao:sample.join(" "),origem:"novo",pasta:"WEB/L1/"+status,anuncio:anuncioRascunho("WEB","demo"+i,sample[0],sample[1]),metricas:{gasto:50+i*100,leads:10+i*9,mql:i*2,faturamento:i*100},historico:[{quando:"2026-01-01",quem:"Demo",o_que:"Registro fictício"}]}));


