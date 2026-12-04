import { ExcecaoHorario, FaixaHorario } from '../../../../shared/models/horario-acesso.model';

export interface HorarioFuncionamento {
  fusoHorario: string;
  faixas: FaixaHorario[];
  diasEspeciais: ExcecaoHorario[];
  usuariosQueSeguem: number;
}

export interface HorarioFuncionamentoRequisicao {
  fusoHorario: string;
  faixas: FaixaHorario[];
}

export const FUSOS_HORARIOS_BRASIL = [
  { valor: 'America/Sao_Paulo', rotulo: 'Brasília (UTC-3)' },
  { valor: 'America/Manaus', rotulo: 'Manaus (UTC-4)' },
  { valor: 'America/Rio_Branco', rotulo: 'Rio Branco (UTC-5)' },
  { valor: 'America/Noronha', rotulo: 'Fernando de Noronha (UTC-2)' },
  { valor: 'America/Cuiaba', rotulo: 'Cuiabá (UTC-4)' },
  { valor: 'America/Campo_Grande', rotulo: 'Campo Grande (UTC-4)' },
  { valor: 'America/Belem', rotulo: 'Belém (UTC-3)' },
  { valor: 'America/Fortaleza', rotulo: 'Fortaleza (UTC-3)' },
  { valor: 'America/Recife', rotulo: 'Recife (UTC-3)' },
  { valor: 'America/Bahia', rotulo: 'Salvador (UTC-3)' },
  { valor: 'America/Porto_Velho', rotulo: 'Porto Velho (UTC-4)' },
  { valor: 'America/Boa_Vista', rotulo: 'Boa Vista (UTC-4)' },
  { valor: 'America/Araguaina', rotulo: 'Araguaína (UTC-3)' }
];
