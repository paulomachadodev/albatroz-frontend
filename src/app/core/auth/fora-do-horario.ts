export const CODIGO_FORA_DO_HORARIO = 'FORA_DO_HORARIO';
export const FUSO_PADRAO = 'America/Sao_Paulo';
const CHAVE_AVISO = 'albatroz.fora-do-horario';
const MENSAGEM_PADRAO = 'Acesso fora do horário permitido.';

export interface AvisoForaDoHorario {
  mensagem: string;
  proximaAbertura: string | null;
  fusoHorario?: string;
}

interface ErroHttpLike {
  status?: number;
  error?: { codigo?: string; erro?: unknown; mensagem?: unknown; proximaAbertura?: string | null } | null;
}

export function ehForaDoHorario(err: unknown): boolean {
  const erro = err as ErroHttpLike | null;
  return erro?.status === 403 && erro.error?.codigo === CODIGO_FORA_DO_HORARIO;
}

export function extrairAviso(err: unknown, fusoHorario?: string): AvisoForaDoHorario {
  const corpo = (err as ErroHttpLike | null)?.error;
  const texto = typeof corpo?.erro === 'string' ? corpo.erro : typeof corpo?.mensagem === 'string' ? corpo.mensagem : MENSAGEM_PADRAO;
  return { mensagem: texto, proximaAbertura: corpo?.proximaAbertura ?? null, fusoHorario };
}

function partesNoFuso(instante: Date, fuso: string): { data: string; hora: string; diaSemana: string } {
  const formato = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'long' });
  const partes = Object.fromEntries(formato.formatToParts(instante).map(parte => [parte.type, parte.value]));
  return {
    data: `${partes['year']}-${partes['month']}-${partes['day']}`,
    hora: `${partes['hour']}:${partes['minute']}`,
    diaSemana: String(partes['weekday']).replace('-feira', '')
  };
}

export function formatarHoraNoFuso(iso: string, fuso: string = FUSO_PADRAO): string {
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) return '';
  return partesNoFuso(instante, fuso).hora;
}

export function descreverProximaAbertura(iso: string | null, fuso: string = FUSO_PADRAO, agora: Date = new Date()): string {
  if (!iso) return '';
  const abertura = new Date(iso);
  if (Number.isNaN(abertura.getTime())) return '';
  const alvo = partesNoFuso(abertura, fuso);
  const hoje = partesNoFuso(agora, fuso);
  const amanha = partesNoFuso(new Date(agora.getTime() + 24 * 60 * 60 * 1000), fuso);
  if (alvo.data === hoje.data) return `Volta às ${alvo.hora} de hoje.`;
  if (alvo.data === amanha.data) return `Volta às ${alvo.hora} de amanhã.`;
  return `Volta às ${alvo.hora} de ${alvo.diaSemana}.`;
}

export function textoDoAviso(aviso: AvisoForaDoHorario, agora: Date = new Date()): string {
  const jaTemHora = /\d{1,2}[:h]\d{0,2}/.test(aviso.mensagem);
  const complemento = jaTemHora ? '' : descreverProximaAbertura(aviso.proximaAbertura, aviso.fusoHorario, agora);
  return complemento ? `${aviso.mensagem} ${complemento}` : aviso.mensagem;
}

export function guardarAviso(aviso: AvisoForaDoHorario): void {
  try {
    sessionStorage.setItem(CHAVE_AVISO, JSON.stringify(aviso));
  } catch {
    return;
  }
}

export function consumirAviso(): AvisoForaDoHorario | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_AVISO);
    if (!bruto) return null;
    sessionStorage.removeItem(CHAVE_AVISO);
    return JSON.parse(bruto) as AvisoForaDoHorario;
  } catch {
    return null;
  }
}
