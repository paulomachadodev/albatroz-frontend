export interface FaixaHorario {
  diasSemana: number;
  horaInicio: string;
  horaFim: string;
}

export interface FaixaExcecao {
  horaInicio: string;
  horaFim: string;
}

export interface ExcecaoHorario {
  id: number;
  dataInicio: string;
  dataFim: string;
  fechado: boolean;
  faixas: FaixaExcecao[];
  motivo?: string | null;
  criadoPor?: string | null;
}

export interface ExcecaoHorarioRequisicao {
  dataInicio: string;
  dataFim: string;
  fechado: boolean;
  faixas: FaixaExcecao[];
  motivo: string | null;
}
