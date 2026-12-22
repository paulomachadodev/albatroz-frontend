import { ListaEscolarItem } from './lista-escolar.model';
import { MotivoReconferenciaItem, StatusItemListaEscolar, StatusListaEscolar } from './lista-escolar-status';

export enum AvisoListaEscolar {
  TrocarSimilar = 1,
  EmFalta = 2,
  AguardandoConferencia = 3
}

export enum MotivoRever {
  TrocarSimilar = 1,
  EmFalta = 2,
  PrecoMudou = 3,
  PendenciaLeitura = 4
}

export const ROTULO_REVER: Record<MotivoRever, string> = {
  [MotivoRever.TrocarSimilar]: 'Rever: trocar por similar',
  [MotivoRever.EmFalta]: 'Rever: em falta',
  [MotivoRever.PrecoMudou]: 'Rever: preço mudou',
  [MotivoRever.PendenciaLeitura]: 'Rever: pendência da leitura'
};

const AVISO_DO_MOTIVO: Record<MotivoRever, AvisoListaEscolar> = {
  [MotivoRever.TrocarSimilar]: AvisoListaEscolar.TrocarSimilar,
  [MotivoRever.EmFalta]: AvisoListaEscolar.EmFalta,
  [MotivoRever.PrecoMudou]: AvisoListaEscolar.AguardandoConferencia,
  [MotivoRever.PendenciaLeitura]: AvisoListaEscolar.AguardandoConferencia
};

export function motivosParaRever(item: ListaEscolarItem): MotivoRever[] {
  const motivos: MotivoRever[] = [];
  if (item.statusItem === StatusItemListaEscolar.SemEstoque
    || item.motivoReconferencia === MotivoReconferenciaItem.EstoqueInsuficiente) {
    motivos.push(MotivoRever.TrocarSimilar);
  }
  if (item.statusItem === StatusItemListaEscolar.NaoTemos) motivos.push(MotivoRever.EmFalta);
  if (item.motivoReconferencia === MotivoReconferenciaItem.PrecoAlterado) motivos.push(MotivoRever.PrecoMudou);
  if (item.pendenteRevisao) motivos.push(MotivoRever.PendenciaLeitura);
  return motivos;
}

export function motivoPrincipalParaRever(item: ListaEscolarItem): MotivoRever | null {
  return motivosParaRever(item)[0] ?? null;
}

export function precisaRever(item: ListaEscolarItem): boolean {
  return motivosParaRever(item).length > 0;
}

export function itemDoAviso(item: ListaEscolarItem, aviso: number): boolean {
  return motivosParaRever(item).some(m => AVISO_DO_MOTIVO[m] === aviso);
}

export function listaTravadaPorStatus(status: StatusListaEscolar | undefined): boolean {
  return status === StatusListaEscolar.Liberada || status === StatusListaEscolar.Liberando;
}
