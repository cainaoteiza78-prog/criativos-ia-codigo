export type Funil = "WEB" | "EMP" | "FM" | "APLICACAO" | "PROFILE";
export type StatusCriativo = "producao" | "revisao" | "aprovado" | "em_teste" | "validado" | "nao_validou" | "reprovado";

export type Anuncio = {
  principal: string[];   // curta, média, longa
  titulos: string[];
  descricoes: string[];
  botao: string;
  link: string;
  capa?: number;          // segundo escolhido como capa
  aprovado?: boolean;
};

export type Metricas = { gasto?: number; leads?: number; mql?: number; faturamento?: number; obs?: string; atualizado?: string };
export type Evento = { quando: string; quem: string; o_que: string };

export type Criativo = {
  id: string; nome: string; codigo: string; arquivo_original?: string; midia?: string;
  funil: Funil; leva: string; status: StatusCriativo;
  formato_gravacao: string; formato_edicao: string; cenario?: string; legenda?: string; edicao_obs?: string;
  duracao_s: number; emendas?: number | null; palavras_por_s?: number | null; transcricao: string;
  origem: "novo" | "frankenstein" | "variacao" | "reedicao"; pai?: string | null;
  pasta: string; importado_do_drive?: boolean; roteiroId?: string; cta?: string; base?: string;
  anuncio?: Anuncio; metricas?: Metricas; historico?: Evento[]; lixeira?: boolean; demo?: boolean;
};

export type Hook = { id: string; leva: string; funil: string; formato_gravacao: string; icp: string; tema: string; status: string;
  fala: string; ativo_que_filtra?: string; pergunta_caixinha?: string; tom?: string; nota?: string; sazonal?: string };
export type Corpo = { id: string; leva: string; status: string; angulo: string; fala: string; combina_com?: string };
export type Cta = { id: string; funil: string; status: string; fala: string };
export type Combo = { criativo: string; hook: string; corpo: string; edicao: string };

export type Roteiro = {
  id: string; codigo: string; leva: string; funil: Funil; icp: string;
  origem: "novo" | "frankenstein" | "variacao"; pai?: string; hookId?: string; corpoId?: string; ctaId: string;
  ativo?: string; pergunta?: string; gancho: string; corpo: string; cta: string;
  tipo?: string;      // tipo de copy (kb/tipos-de-copy.md): caixa | direta | historia | contraintuitiva | lista | autodiagnostico
  falas?: string[];   // blocos de fala (kb/blocos-de-fala.md): cada um = 1 geração de voz; na copy aparecem separados por "|"
  formatos_gravacao: string[]; formatos_edicao: string[]; anuncio: Anuncio;
  status: "aguardando" | "aprovado" | "reprovado"; motivo?: string; criadoEm: string;
};

export type Etapa = "voz" | "base" | "lipsync" | "edicao" | "pronto";
export type Job = {
  id: string; nome: string; roteiroId: string; formato: string; cta: string; etapa: Etapa;
  estado: "fila" | "rodando" | "aguardando_autorizacao" | "erro" | "ok"; progresso?: number;
  custo_usd: number; erro?: string; base?: string; lote: string; aviso?: string; log?: string;
};

export type Base = { id: string; nome: string; cenario: string; resolucao: string; duracao: string; conferido: string; obs: string; usos: number; midia?: string };

export const PERMISSOES = {
  ver_biblioteca: "Ver biblioteca",
  criar_lote: "Criar lote de roteiros",
  aprovar_roteiro: "Aprovar/reprovar roteiro",
  aprovar_video: "Aprovar/reprovar vídeo",
  autorizar_gasto: "Autorizar gasto de API",
  editar_kb: "Editar base de conhecimento",
  organizar_pastas: "Criar e mover pastas",
  importar_metricas: "Lançar métricas e marcar validado",
  admin: "Administrar perfis",
} as const;
export type Permissao = keyof typeof PERMISSOES;

export type Perfil = { id: string; nome: string; email: string; modelo: string; permissoes: Permissao[]; funis: Funil[] | "todos"; ativo: boolean };

export type NaoFazer = { id: string; criativo: string; motivos: string[]; trecho?: string; obs: string; quando: string; midia?: string;
  roteiro?: string; tipo?: string; bases?: string[] };  // roteiro = copy falada; bases = vídeos-base usados ("Base ruim" tira da rotação)

export type Autorizacao = { id: string; lote: string; descricao: string; custo_usd: number; itens: number; estado: "pendente" | "autorizado" | "recusado"; quando: string };
