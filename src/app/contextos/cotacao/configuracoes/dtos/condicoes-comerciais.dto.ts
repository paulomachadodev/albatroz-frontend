export interface CondicoesComerciaisAtualizarRequisicao {
  parcelaMinimaValor: number;
  parcelasMaximas: number;
  descontoPixPercentual: number;
  descontoDinheiroPercentual: number;
  descontoEscolaParceiraPixPercentual: number;
  descontoEscolaParceiraDinheiroPercentual: number;
  validadeDias: number;
  textoEntrega: string | null;
  textoRetirada: string | null;
  textoObservacaoCores: string;
  textoAvisoPrecoEstoque: string;
  rotuloPagamentoDebito: string;
  whatsappAtendimento: string;
  textoHorarioAtendimento: string;
  reconferirPorPreco: boolean;
  reconferirPorEstoque: boolean;
  mesViradaAnoLetivo: number;
  semDescontoSulfite: boolean;
  semDescontoPromocao: boolean;
  maximoItensRetirados: number;
}
