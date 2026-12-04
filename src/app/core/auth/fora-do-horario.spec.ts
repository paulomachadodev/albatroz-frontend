import { HttpErrorResponse } from '@angular/common/http';
import { consumirAviso, descreverProximaAbertura, ehForaDoHorario, extrairAviso, formatarHoraNoFuso, guardarAviso, textoDoAviso } from './fora-do-horario';

function erro403(corpo: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status: 403, error: corpo });
}

describe('fora-do-horario', () => {
  afterEach(() => sessionStorage.clear());

  it('reconhece apenas 403 com o código FORA_DO_HORARIO', () => {
    expect(ehForaDoHorario(erro403({ codigo: 'FORA_DO_HORARIO' }))).toBeTrue();
    expect(ehForaDoHorario(erro403({ codigo: 'OUTRO' }))).toBeFalse();
    expect(ehForaDoHorario(new HttpErrorResponse({ status: 401, error: { codigo: 'FORA_DO_HORARIO' } }))).toBeFalse();
    expect(ehForaDoHorario(null)).toBeFalse();
  });

  it('extrai a mensagem do servidor e a próxima abertura', () => {
    const aviso = extrairAviso(erro403({ sucesso: false, codigo: 'FORA_DO_HORARIO', erro: 'Acesso fora do horário permitido.', proximaAbertura: '2026-12-07T11:30:00Z' }));
    expect(aviso.mensagem).toBe('Acesso fora do horário permitido.');
    expect(aviso.proximaAbertura).toBe('2026-12-07T11:30:00Z');
  });

  it('usa mensagem padrão quando o servidor não manda texto', () => {
    expect(extrairAviso(erro403({ codigo: 'FORA_DO_HORARIO' })).mensagem).toBe('Acesso fora do horário permitido.');
  });

  it('formata a hora no fuso da empresa', () => {
    expect(formatarHoraNoFuso('2026-12-07T11:30:00Z', 'America/Sao_Paulo')).toBe('08:30');
    expect(formatarHoraNoFuso('2026-12-07T11:30:00Z', 'America/Manaus')).toBe('07:30');
    expect(formatarHoraNoFuso('invalido')).toBe('');
  });

  describe('descreverProximaAbertura', () => {
    const agora = new Date('2026-12-05T22:00:00Z');

    it('diz o dia da semana quando é depois de amanhã', () => {
      expect(descreverProximaAbertura('2026-12-07T11:30:00Z', 'America/Sao_Paulo', agora)).toBe('Volta às 08:30 de segunda.');
    });

    it('diz amanhã e hoje', () => {
      expect(descreverProximaAbertura('2026-12-06T11:30:00Z', 'America/Sao_Paulo', agora)).toBe('Volta às 08:30 de amanhã.');
      expect(descreverProximaAbertura('2026-12-05T23:30:00Z', 'America/Sao_Paulo', agora)).toBe('Volta às 20:30 de hoje.');
    });

    it('devolve vazio sem próxima abertura', () => {
      expect(descreverProximaAbertura(null)).toBe('');
    });
  });

  describe('textoDoAviso', () => {
    const agora = new Date('2026-12-05T22:00:00Z');

    it('completa a mensagem com a próxima abertura', () => {
      const texto = textoDoAviso({ mensagem: 'Acesso fora do horário permitido.', proximaAbertura: '2026-12-07T11:30:00Z' }, agora);
      expect(texto).toBe('Acesso fora do horário permitido. Volta às 08:30 de segunda.');
    });

    it('não repete quando a mensagem do servidor já traz o horário', () => {
      const texto = textoDoAviso({ mensagem: 'Acesso fora do horário permitido. Volta às 08:30 de segunda.', proximaAbertura: '2026-12-07T11:30:00Z' }, agora);
      expect(texto).toBe('Acesso fora do horário permitido. Volta às 08:30 de segunda.');
    });
  });

  it('guarda o aviso uma única vez para a tela de login', () => {
    guardarAviso({ mensagem: 'Fora do horário.', proximaAbertura: null });
    expect(consumirAviso()?.mensagem).toBe('Fora do horário.');
    expect(consumirAviso()).toBeNull();
  });
});
