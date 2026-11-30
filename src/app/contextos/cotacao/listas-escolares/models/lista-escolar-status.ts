export enum StatusListaEscolar {
  Cotada = 1,
  ReCotada = 2,
  Existente = 3,
  Liberando = 4,
  Liberada = 5
}

export enum StatusItemListaEscolar {
  Encontrado = 1,
  NaoEncontrado = 2,
  MarcaSubstituida = 3,
  SemEstoque = 4,
  NaoTemos = 5,
  AEscolher = 6
}

export enum SituacaoDoItem {
  ComProduto = 1,
  AEscolher = 2,
  NaoTemos = 3,
  NaoVendemos = 4
}

export const OPCOES_SITUACAO_DO_ITEM: { valor: SituacaoDoItem; rotulo: string }[] = [
  { valor: SituacaoDoItem.ComProduto, rotulo: 'Vendemos' },
  { valor: SituacaoDoItem.AEscolher, rotulo: 'A escolher' },
  { valor: SituacaoDoItem.NaoTemos, rotulo: 'Não temos' },
  { valor: SituacaoDoItem.NaoVendemos, rotulo: 'Não vendemos' }
];

export function situacaoDoItem(status: StatusItemListaEscolar): SituacaoDoItem {
  switch (status) {
    case StatusItemListaEscolar.AEscolher: return SituacaoDoItem.AEscolher;
    case StatusItemListaEscolar.NaoTemos:
    case StatusItemListaEscolar.SemEstoque: return SituacaoDoItem.NaoTemos;
    case StatusItemListaEscolar.NaoEncontrado: return SituacaoDoItem.NaoVendemos;
    default: return SituacaoDoItem.ComProduto;
  }
}

export enum MotivoPendenciaItem {
  RecuperadoNaVerificacao = 1,
  TextoIlegivel = 2,
  PossivelRepetido = 3,
  ConfiraQuantidade = 4,
  RepeticaoRemovida = 5
}

export const ROTULO_STATUS_LISTA: Record<StatusListaEscolar, string> = {
  [StatusListaEscolar.Cotada]: 'Cotada',
  [StatusListaEscolar.ReCotada]: 'Re-cotada',
  [StatusListaEscolar.Existente]: 'Existente',
  [StatusListaEscolar.Liberando]: 'Liberando',
  [StatusListaEscolar.Liberada]: 'Liberada'
};

export const ROTULO_STATUS_ITEM: Record<StatusItemListaEscolar, string> = {
  [StatusItemListaEscolar.Encontrado]: 'encontrado',
  [StatusItemListaEscolar.NaoEncontrado]: 'não encontrado',
  [StatusItemListaEscolar.MarcaSubstituida]: 'marca substituída',
  [StatusItemListaEscolar.SemEstoque]: 'sem estoque',
  [StatusItemListaEscolar.NaoTemos]: 'não temos',
  [StatusItemListaEscolar.AEscolher]: 'a escolher'
};

export const ROTULO_MOTIVO_PENDENCIA: Record<MotivoPendenciaItem, string> = {
  [MotivoPendenciaItem.RecuperadoNaVerificacao]: 'Linha recuperada na verificação — confira descrição e quantidade',
  [MotivoPendenciaItem.TextoIlegivel]: 'Texto ilegível na lista — confira com o documento original',
  [MotivoPendenciaItem.PossivelRepetido]: 'Possível repetido — veja se a lista pede mesmo este item de novo',
  [MotivoPendenciaItem.ConfiraQuantidade]: 'Confira a quantidade — a soma passa do que a linha pede',
  [MotivoPendenciaItem.RepeticaoRemovida]: 'Repetição removida na leitura — confira se ficou certo'
};

export enum MotivoReconferenciaItem {
  PrecoAlterado = 1,
  EstoqueInsuficiente = 2
}
