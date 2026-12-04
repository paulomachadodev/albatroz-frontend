import { ANTECEDENCIA_AVISO_MS, ESPERA_MINIMA_MS, agendarFimDeAcesso } from './horario-acesso.service';

describe('agendarFimDeAcesso', () => {
  const agora = Date.parse('2026-12-07T20:00:00Z');

  it('avisa cinco minutos antes do fim e reconsulta no fim', () => {
    const fim = new Date(agora + 60 * 60 * 1000).toISOString();
    const agendamento = agendarFimDeAcesso(fim, agora);
    expect(agendamento.avisoEmMs).toBe(60 * 60 * 1000 - ANTECEDENCIA_AVISO_MS);
    expect(agendamento.reconsultarEmMs).toBe(60 * 60 * 1000);
  });

  it('avisa na hora quando faltam menos de cinco minutos', () => {
    const fim = new Date(agora + 2 * 60 * 1000).toISOString();
    expect(agendarFimDeAcesso(fim, agora).avisoEmMs).toBe(0);
  });

  it('não avisa quando o fim já passou e espera o mínimo para reconsultar', () => {
    const fim = new Date(agora - 1000).toISOString();
    const agendamento = agendarFimDeAcesso(fim, agora);
    expect(agendamento.avisoEmMs).toBeNull();
    expect(agendamento.reconsultarEmMs).toBe(ESPERA_MINIMA_MS);
  });

  it('não agenda nada sem fim da faixa', () => {
    expect(agendarFimDeAcesso(null, agora)).toEqual({ avisoEmMs: null, reconsultarEmMs: null });
    expect(agendarFimDeAcesso('texto', agora)).toEqual({ avisoEmMs: null, reconsultarEmMs: null });
  });
});
