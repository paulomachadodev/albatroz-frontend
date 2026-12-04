import { FaixaExcecao, FaixaHorario } from '../models/horario-acesso.model';

export interface DiaSemana {
  bit: number;
  rotulo: string;
  inicial: string;
  nome: string;
}

export const DIAS_SEMANA: DiaSemana[] = [
  { bit: 1, rotulo: 'Dom', inicial: 'D', nome: 'Domingo' },
  { bit: 2, rotulo: 'Seg', inicial: 'S', nome: 'Segunda-feira' },
  { bit: 4, rotulo: 'Ter', inicial: 'T', nome: 'Terça-feira' },
  { bit: 8, rotulo: 'Qua', inicial: 'Q', nome: 'Quarta-feira' },
  { bit: 16, rotulo: 'Qui', inicial: 'Q', nome: 'Quinta-feira' },
  { bit: 32, rotulo: 'Sex', inicial: 'S', nome: 'Sexta-feira' },
  { bit: 64, rotulo: 'Sáb', inicial: 'S', nome: 'Sábado' }
];

export const TODOS_OS_DIAS = 127;
export const DIAS_UTEIS = 62;
export const FINS_DE_SEMANA = 65;
export const MAXIMO_FAIXAS_POR_DIA = 2;

export function diaMarcado(mascara: number, bit: number): boolean {
  return (mascara & bit) !== 0;
}

export function alternarDia(mascara: number, bit: number): number {
  return diaMarcado(mascara, bit) ? mascara & ~bit : mascara | bit;
}

export function resumoDias(mascara: number): string {
  const valor = mascara & TODOS_OS_DIAS;
  if (valor === 0) return 'Nenhum dia';
  if (valor === TODOS_OS_DIAS) return 'Todos os dias';
  if (valor === DIAS_UTEIS) return 'Seg a sex';
  if (valor === FINS_DE_SEMANA) return 'Fins de semana';

  const grupos: DiaSemana[][] = [];
  let atual: DiaSemana[] = [];
  for (const dia of DIAS_SEMANA) {
    if (diaMarcado(valor, dia.bit)) {
      atual.push(dia);
    } else if (atual.length) {
      grupos.push(atual);
      atual = [];
    }
  }
  if (atual.length) grupos.push(atual);

  return grupos
    .map(grupo => grupo.length >= 3
      ? `${grupo[0].rotulo} a ${grupo[grupo.length - 1].rotulo.toLocaleLowerCase('pt-BR')}`
      : grupo.map(dia => dia.rotulo).join(', '))
    .join(', ');
}

export function resumoHorario(horaInicio: string, horaFim: string): string {
  return `${horaInicio}–${horaFim}`;
}

export function resumoFaixa(faixa: FaixaHorario): string {
  return `${resumoDias(faixa.diasSemana)} · ${resumoHorario(faixa.horaInicio, faixa.horaFim)}`;
}

export function resumoFaixasExcecao(faixas: FaixaExcecao[]): string {
  return faixas.map(faixa => resumoHorario(faixa.horaInicio, faixa.horaFim)).join(' · ');
}

export function normalizarHora(valor: string | null | undefined): string {
  return (valor ?? '').slice(0, 5);
}

export function minutosDaHora(valor: string): number {
  const encontrado = /^(\d{2}):(\d{2})/.exec(valor ?? '');
  if (!encontrado) return Number.NaN;
  const hora = Number(encontrado[1]);
  const minuto = Number(encontrado[2]);
  if (hora > 23 || minuto > 59) return Number.NaN;
  return hora * 60 + minuto;
}

export function faixaEmBranco(faixa: FaixaHorario): boolean {
  return faixa.diasSemana === 0 && !faixa.horaInicio && !faixa.horaFim;
}

export function validarFaixas(faixas: FaixaHorario[]): string | null {
  for (const faixa of faixas) {
    if ((faixa.diasSemana & TODOS_OS_DIAS) === 0 || !faixa.horaInicio || !faixa.horaFim) {
      return 'Preencha os dias e o horário de todas as faixas, ou apague a faixa vazia.';
    }
    const inicio = minutosDaHora(faixa.horaInicio);
    const fim = minutosDaHora(faixa.horaFim);
    if (Number.isNaN(inicio) || Number.isNaN(fim)) return 'Informe horários válidos.';
    if (fim <= inicio) return 'O horário final precisa ser depois do inicial.';
  }

  for (const dia of DIAS_SEMANA) {
    const doDia = faixas
      .filter(faixa => diaMarcado(faixa.diasSemana, dia.bit))
      .map(faixa => ({ inicio: minutosDaHora(faixa.horaInicio), fim: minutosDaHora(faixa.horaFim) }))
      .sort((a, b) => a.inicio - b.inicio);
    if (doDia.length > MAXIMO_FAIXAS_POR_DIA) {
      return `No máximo ${MAXIMO_FAIXAS_POR_DIA} faixas por dia (${dia.nome}).`;
    }
    for (let i = 1; i < doDia.length; i++) {
      if (doDia[i].inicio < doDia[i - 1].fim) return `As faixas de ${dia.nome} se sobrepõem.`;
    }
  }
  return null;
}

export function validarFaixasExcecao(faixas: FaixaExcecao[]): string | null {
  if (faixas.length === 0) return 'Informe ao menos uma faixa de horário.';
  if (faixas.length > MAXIMO_FAIXAS_POR_DIA) return `No máximo ${MAXIMO_FAIXAS_POR_DIA} faixas por dia.`;
  const intervalos: { inicio: number; fim: number }[] = [];
  for (const faixa of faixas) {
    if (!faixa.horaInicio || !faixa.horaFim) return 'Preencha o horário de todas as faixas, ou apague a faixa vazia.';
    const inicio = minutosDaHora(faixa.horaInicio);
    const fim = minutosDaHora(faixa.horaFim);
    if (Number.isNaN(inicio) || Number.isNaN(fim)) return 'Informe horários válidos.';
    if (fim <= inicio) return 'O horário final precisa ser depois do inicial.';
    intervalos.push({ inicio, fim });
  }
  intervalos.sort((x, y) => x.inicio - y.inicio);
  for (let i = 1; i < intervalos.length; i++) {
    if (intervalos[i].inicio < intervalos[i - 1].fim) return 'As faixas se sobrepõem.';
  }
  return null;
}

export function horarioDaLojaParaDias(loja: FaixaHorario[], mascara: number): { horaInicio: string; horaFim: string } | null {
  if (mascara === 0) return null;
  const cobre = loja.find(faixa => (faixa.diasSemana & mascara) === mascara)
    ?? loja.find(faixa => (faixa.diasSemana & mascara) !== 0);
  return cobre ? { horaInicio: cobre.horaInicio, horaFim: cobre.horaFim } : null;
}

export function faixasIguais(a: FaixaHorario[], b: FaixaHorario[]): boolean {
  return JSON.stringify(a.map(f => [f.diasSemana, f.horaInicio, f.horaFim])) === JSON.stringify(b.map(f => [f.diasSemana, f.horaInicio, f.horaFim]));
}

export function formatarDataIso(valor: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor ?? '');
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : valor;
}

export function resumoPeriodo(dataInicio: string, dataFim: string): string {
  return dataInicio === dataFim ? formatarDataIso(dataInicio) : `${formatarDataIso(dataInicio)} a ${formatarDataIso(dataFim)}`;
}
