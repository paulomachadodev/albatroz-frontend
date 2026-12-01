export const RitmoDaMeta = {
  MesComecando: 1,
  MetaBatida: 2,
  FaltaPouco: 3,
  NoRitmo: 4,
  QuaseNoRitmo: 5,
  PrecisaAcelerar: 6
} as const;

export type RitmoDaMeta = (typeof RitmoDaMeta)[keyof typeof RitmoDaMeta];

export const MENSAGEM_DO_RITMO: Record<RitmoDaMeta, string> = {
  [RitmoDaMeta.MesComecando]: '🌱 Mês começando. Bora construir sua meta!',
  [RitmoDaMeta.MetaBatida]: '🎉 Meta batida! Parabéns!',
  [RitmoDaMeta.FaltaPouco]: '🔥 Mais um pouquinho e você bate a meta!',
  [RitmoDaMeta.NoRitmo]: '👏 Você está indo muito bem. Continue assim!',
  [RitmoDaMeta.QuaseNoRitmo]: '💪 Quase no ritmo. Um empurrãozinho resolve!',
  [RitmoDaMeta.PrecisaAcelerar]: '🚀 Dá para melhorar. Vamos acelerar!'
};

export interface Corredor {
  posicao: number | null;
  nome: string;
  percentual: number | null;
  vendas: number | null;
  percentualQueFaltaNoTicket: number | null;
  ehVoce: boolean;
}

export interface ContagemEstoqueResumo {
  contadosHoje: number;
  metaDiaria: number;
  contadosSemana: number;
  metaSemanal: number;
  contadosMes: number;
  metaMensal: number;
}

export interface ListasEmConferenciaResumo {
  total: number;
  diasMaisAntiga: number;
}

export interface ListasLiberadasComAviso {
  comTrocarSimilar: number;
  comItensFaltantes: number;
  faltantesJaChegaram: number;
}

export interface PainelVendedor {
  nomeDoVendedor: string | null;
  temMeta: boolean;
  vendasAtualizadasEm: string | null;
  minhaMeta: { percentual: number; ritmo: RitmoDaMeta } | null;
  ticket: { ideal: number; percentualQueFalta: number | null } | null;
  corrida: {
    classificados: Corredor[];
    semMeta: Corredor[];
    pontosParaPassar: number | null;
    nomeDeQuemEstaNaFrente: string | null;
  } | null;
  hoje: { vendas: number; percentualQueFaltaNoTicket: number | null } | null;
  itensPorVenda: { meus: number | null; equipe: number | null } | null;
  ritmo: { dia: number; realizado: number | null; esperado: number }[] | null;
  semVendedor: { percentual: number; percentualNoMesAnterior: number | null } | null;
  contagemEstoque: ContagemEstoqueResumo | null;
  listasEmConferencia: ListasEmConferenciaResumo | null;
  listasLiberadasComAviso: ListasLiberadasComAviso | null;
}
