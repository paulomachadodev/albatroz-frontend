import { ExcecaoHorario, FaixaHorario } from '../../../../shared/models/horario-acesso.model';

export interface HorarioAcessoUsuario {
  restringir: boolean;
  segueHorarioLoja: boolean;
  faixas: FaixaHorario[];
  faixasEfetivas: FaixaHorario[];
  excecoes: ExcecaoHorario[];
}

export interface HorarioAcessoUsuarioRequisicao {
  restringir: boolean;
  segueHorarioLoja: boolean;
  faixas: FaixaHorario[];
}
