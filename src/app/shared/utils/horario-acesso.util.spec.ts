import { FaixaHorario } from '../models/horario-acesso.model';
import {
  DIAS_UTEIS, FINS_DE_SEMANA, TODOS_OS_DIAS, alternarDia, diaMarcado, faixasIguais, formatarDataIso, horarioDaLojaParaDias,
  minutosDaHora, normalizarHora, resumoDias, resumoFaixa, resumoPeriodo, validarFaixas, validarFaixasExcecao
} from './horario-acesso.util';

const faixa = (diasSemana: number, horaInicio: string, horaFim: string): FaixaHorario => ({ diasSemana, horaInicio, horaFim });

describe('horario-acesso.util', () => {
  describe('máscara de dias', () => {
    it('usa 1 para domingo e 64 para sábado', () => {
      expect(diaMarcado(1, 1)).toBeTrue();
      expect(diaMarcado(64, 64)).toBeTrue();
      expect(diaMarcado(DIAS_UTEIS, 1)).toBeFalse();
      expect(diaMarcado(DIAS_UTEIS, 2)).toBeTrue();
    });

    it('alterna o bit sem mexer nos outros', () => {
      expect(alternarDia(0, 4)).toBe(4);
      expect(alternarDia(6, 4)).toBe(2);
      expect(alternarDia(TODOS_OS_DIAS, 64)).toBe(63);
    });

    it('define os atalhos', () => {
      expect(DIAS_UTEIS).toBe(2 | 4 | 8 | 16 | 32);
      expect(FINS_DE_SEMANA).toBe(1 | 64);
    });
  });

  describe('resumoDias', () => {
    it('reconhece os atalhos', () => {
      expect(resumoDias(DIAS_UTEIS)).toBe('Seg a sex');
      expect(resumoDias(FINS_DE_SEMANA)).toBe('Fins de semana');
      expect(resumoDias(TODOS_OS_DIAS)).toBe('Todos os dias');
      expect(resumoDias(0)).toBe('Nenhum dia');
    });

    it('lista dias soltos e agrupa três ou mais seguidos', () => {
      expect(resumoDias(64)).toBe('Sáb');
      expect(resumoDias(2 | 8)).toBe('Seg, Qua');
      expect(resumoDias(4 | 8 | 16)).toBe('Ter a qui');
      expect(resumoDias(1 | 2)).toBe('Dom, Seg');
    });
  });

  it('resume a faixa de forma legível', () => {
    expect(resumoFaixa(faixa(DIAS_UTEIS, '08:30', '18:30'))).toBe('Seg a sex · 08:30–18:30');
  });

  describe('validarFaixas', () => {
    it('aceita manhã e tarde no mesmo dia', () => {
      expect(validarFaixas([faixa(DIAS_UTEIS, '08:30', '12:00'), faixa(DIAS_UTEIS, '14:00', '18:30')])).toBeNull();
    });

    it('aceita faixas encostadas, pois o fim é exclusivo', () => {
      expect(validarFaixas([faixa(2, '08:00', '12:00'), faixa(2, '12:00', '18:00')])).toBeNull();
    });

    it('recusa fim antes ou igual ao início', () => {
      expect(validarFaixas([faixa(2, '18:00', '08:00')])).toContain('depois do inicial');
      expect(validarFaixas([faixa(2, '08:00', '08:00')])).toContain('depois do inicial');
    });

    it('recusa sobreposição no mesmo dia e libera dias diferentes', () => {
      expect(validarFaixas([faixa(2 | 4, '08:00', '12:00'), faixa(4, '11:00', '15:00')])).toContain('se sobrepõem');
      expect(validarFaixas([faixa(2, '08:00', '12:00'), faixa(4, '11:00', '15:00')])).toBeNull();
    });

    it('recusa mais de duas faixas no mesmo dia', () => {
      const tres = [faixa(2, '08:00', '10:00'), faixa(2, '11:00', '13:00'), faixa(2, '14:00', '16:00')];
      expect(validarFaixas(tres)).toContain('No máximo 2 faixas');
    });

    it('recusa faixa sem dia ou sem horário', () => {
      expect(validarFaixas([faixa(0, '08:00', '12:00')])).toContain('Preencha');
      expect(validarFaixas([faixa(2, '', '')])).toContain('Preencha');
    });

    it('aceita lista vazia', () => {
      expect(validarFaixas([])).toBeNull();
    });
  });

  describe('validarFaixasExcecao', () => {
    it('exige ao menos uma faixa', () => {
      expect(validarFaixasExcecao([])).toContain('ao menos uma faixa');
    });

    it('recusa sobreposição, fim inválido e mais de duas', () => {
      expect(validarFaixasExcecao([{ horaInicio: '08:00', horaFim: '12:00' }, { horaInicio: '11:00', horaFim: '13:00' }])).toBe('As faixas se sobrepõem.');
      expect(validarFaixasExcecao([{ horaInicio: '12:00', horaFim: '11:00' }])).toContain('depois do inicial');
      expect(validarFaixasExcecao([{ horaInicio: '08:00', horaFim: '09:00' }, { horaInicio: '10:00', horaFim: '11:00' }, { horaInicio: '12:00', horaFim: '13:00' }])).toContain('No máximo');
    });

    it('aceita duas faixas separadas', () => {
      expect(validarFaixasExcecao([{ horaInicio: '08:00', horaFim: '12:00' }, { horaInicio: '14:00', horaFim: '17:00' }])).toBeNull();
    });
  });

  describe('horarioDaLojaParaDias', () => {
    const loja = [faixa(DIAS_UTEIS, '08:30', '18:30'), faixa(64, '09:00', '13:00')];

    it('traz o horário da faixa que cobre todos os dias marcados', () => {
      expect(horarioDaLojaParaDias(loja, DIAS_UTEIS)).toEqual({ horaInicio: '08:30', horaFim: '18:30' });
      expect(horarioDaLojaParaDias(loja, 64)).toEqual({ horaInicio: '09:00', horaFim: '13:00' });
      expect(horarioDaLojaParaDias(loja, 2 | 4)).toEqual({ horaInicio: '08:30', horaFim: '18:30' });
    });

    it('usa a faixa que cobre parte dos dias quando nenhuma cobre todos', () => {
      expect(horarioDaLojaParaDias(loja, 2 | 64)).toEqual({ horaInicio: '08:30', horaFim: '18:30' });
    });

    it('devolve nulo sem faixa correspondente', () => {
      expect(horarioDaLojaParaDias(loja, 1)).toBeNull();
      expect(horarioDaLojaParaDias([], DIAS_UTEIS)).toBeNull();
      expect(horarioDaLojaParaDias(loja, 0)).toBeNull();
    });
  });

  it('converte hora em minutos', () => {
    expect(minutosDaHora('08:30')).toBe(510);
    expect(minutosDaHora('00:00')).toBe(0);
    expect(minutosDaHora('24:00')).toBeNaN();
    expect(minutosDaHora('')).toBeNaN();
  });

  it('normaliza a hora para HH:mm', () => {
    expect(normalizarHora('08:30:00')).toBe('08:30');
    expect(normalizarHora(null)).toBe('');
  });

  it('compara listas de faixas', () => {
    expect(faixasIguais([faixa(2, '08:00', '12:00')], [faixa(2, '08:00', '12:00')])).toBeTrue();
    expect(faixasIguais([faixa(2, '08:00', '12:00')], [faixa(2, '08:00', '13:00')])).toBeFalse();
  });

  it('formata datas e períodos', () => {
    expect(formatarDataIso('2026-12-25')).toBe('25/12/2026');
    expect(resumoPeriodo('2026-12-25', '2026-12-25')).toBe('25/12/2026');
    expect(resumoPeriodo('2026-11-27', '2026-11-30')).toBe('27/11/2026 a 30/11/2026');
  });
});
