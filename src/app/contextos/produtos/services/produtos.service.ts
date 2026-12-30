import { Injectable } from '@angular/core';
import { HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from '../../../core/http/api.service';
import { OpcaoSelectBusca } from '../../../shared/components/select-busca/select-busca.component';
import { Resultado, Paginacao } from '../../../core/models';
import { ParametrosPaginacao } from '../../../core/models/paginacao.model';
import { ProdutoDetalhe, ProdutoResumo, ProdutoTipo, ListaPreco, ProdutoEnriquecimento, ProdutoTributacao, MarketplaceProduto, ProdutoAnalise, ImagemCandidata, ProdutoSelecionavel, SituacaoPublicacao, CanalPublicacao } from '../models/produto.model';
import { DiagnosticoSeo } from '../models/diagnostico-seo.model';
import { RegistroHistoricoProduto } from '../models/historico-produto.model';
import {
  ProdutoDadosErpRequisicao,
  ProdutoImagensReordenarRequisicao,
  AdicionarFornecedorProdutoRequisicao,
  AtualizarFornecedorProdutoRequisicao,
  CriarListaPrecoRequisicao,
  AtualizarListaPrecoRequisicao,
  AtualizarEnriquecimentoProdutoRequisicao,
  AtualizarTributacaoProdutoRequisicao
} from '../dtos/produto-requisicao.dto';
import {
  ProdutoImagemUploadResposta, ProdutoImportarImagensResposta, ProdutoEstoqueResposta,
  AlterarProdutoEmMassaItem, AlterarProdutosEmMassaResposta, LinhaDaPlanilhaEmMassa,
  ImportarFornecedorEmMassaItem, ImportarFornecedoresEmMassaResposta
} from '../dtos/produto-resposta.dto';

export interface ProdutoFiltro {
  texto?: string;
  tipo?: ProdutoTipo;
  situacao?: string;
  curvaAbc?: string;
  temImagem?: boolean;
  tinyIdFornecedor?: number;
  idFornecedor?: number;
  idCategoria?: number;
  categoriasRaiz?: string[];
  idMarca?: number;
  comEstoque?: boolean;
  temQuantidadePorCaixa?: boolean;
  publicacaoSituacao?: SituacaoPublicacao;
  publicacaoCanal?: CanalPublicacao;
  ordenarPor?: string;
  direcao?: 'asc' | 'desc';
}

export interface EstadoListaProdutos {
  filtro: ProdutoFiltro;
  pagina: number;
  tamanhoPagina: number;
  marcaSelecionada?: OpcaoSelectBusca | null;
  fornecedorSelecionado?: OpcaoSelectBusca | null;
}

export interface ImagemCandidataFiltro {
  texto?: string;
  status?: number[];
}

@Injectable({ providedIn: 'root' })
export class ProdutosService {
  private endpoint = '/v1/produtos';

  estadoLista: EstadoListaProdutos | null = null;

  constructor(private api: ApiService) {}

  listar(paginacao: ParametrosPaginacao, filtros?: ProdutoFiltro): Observable<Resultado<Paginacao<ProdutoResumo>>> {
    return this.api.getPaginado<ProdutoResumo>(this.endpoint, paginacao, filtros);
  }

  obterDiagnosticoSeo(paginacao: ParametrosPaginacao): Observable<Resultado<DiagnosticoSeo>> {
    return this.api.get<DiagnosticoSeo>(`${this.endpoint}/diagnostico-seo`, paginacao);
  }

  listarSelecao(filtros: ProdutoFiltro): Observable<Resultado<ProdutoSelecionavel[]>> {
    return this.api.get<ProdutoSelecionavel[]>(`${this.endpoint}/selecao`, filtros);
  }

  obter(id: number): Observable<Resultado<ProdutoDetalhe>> {
    return this.api.get<ProdutoDetalhe>(`${this.endpoint}/${id}`);
  }

  atualizarDadosErp(id: number, requisicao: ProdutoDadosErpRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/dados-erp`, requisicao);
  }

  uploadImagem(id: number, arquivo: File, indice?: number): Observable<Resultado<ProdutoImagemUploadResposta>> {
    const formData = new FormData();
    formData.append('file', arquivo);
    const posicao = indice === undefined ? '' : `?indice=${indice}`;
    return this.api.post<ProdutoImagemUploadResposta>(`${this.endpoint}/${id}/imagens${posicao}`, formData);
  }

  uploadImagemPorUrl(id: number, url: string): Observable<Resultado<ProdutoImagemUploadResposta>> {
    return this.api.post<ProdutoImagemUploadResposta>(`${this.endpoint}/${id}/imagens/url`, { url });
  }

  obterEstoque(id: number, pagina: number, tamanho: number): Observable<Resultado<ProdutoEstoqueResposta>> {
    return this.api.get<ProdutoEstoqueResposta>(`${this.endpoint}/${id}/estoque`, { pagina, tamanho });
  }

  obterHistorico(id: number, pagina: number, tamanho: number): Observable<Resultado<Paginacao<RegistroHistoricoProduto>>> {
    return this.api.getPaginado<RegistroHistoricoProduto>(`${this.endpoint}/${id}/historico`, { pagina, tamanho });
  }

  reordenarImagens(id: number, requisicao: ProdutoImagensReordenarRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/imagens/reordenar`, requisicao);
  }

  excluirImagem(id: number, imagemId: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpoint}/${id}/imagens/${imagemId}`);
  }

  excluirTodasImagens(id: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpoint}/${id}/imagens`);
  }

  listarImagensCandidatas(paginacao: ParametrosPaginacao, filtro?: ImagemCandidataFiltro): Observable<Resultado<Paginacao<ImagemCandidata>>> {
    return this.api.getPaginado<ImagemCandidata>(`${this.endpoint}/imagens-candidatas`, paginacao, filtro);
  }

  aprovarImagemCandidata(idCandidata: number): Observable<Resultado<ProdutoImagemUploadResposta>> {
    return this.api.put<ProdutoImagemUploadResposta>(`${this.endpoint}/imagens-candidatas/${idCandidata}/aprovar`, {});
  }

  alterarStatusImagemCandidata(idCandidata: number, status: number): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/imagens-candidatas/${idCandidata}/status`, { status });
  }

  exportarPlanilhaEmMassa(idsProduto: number[]): Observable<Resultado<LinhaDaPlanilhaEmMassa[]>> {
    return this.api.post<LinhaDaPlanilhaEmMassa[]>(`${this.endpoint}/planilha-em-massa`, { idsProduto });
  }

  alterarEmMassa(itens: AlterarProdutoEmMassaItem[]): Observable<Resultado<AlterarProdutosEmMassaResposta>> {
    return this.api.post<AlterarProdutosEmMassaResposta>(`${this.endpoint}/alterar-em-massa`, { itens });
  }

  migrarImagensTinyParaR2(): Observable<Resultado<{ idJob: string }>> {
    return this.api.post<{ idJob: string }>(`${this.endpoint}/imagens/migrar-tiny-r2`, {});
  }

  importarImagensLote(
    arquivos: File[], confirmar: boolean,
    modoCorrespondencia: 'codigo_produto' | 'codigo_fornecedor' = 'codigo_fornecedor',
    pularSeJaTemImagem = true
  ): Observable<Resultado<ProdutoImportarImagensResposta>> {
    const formData = new FormData();
    arquivos.forEach(arquivo => formData.append('files', arquivo));
    formData.append('confirmar', String(confirmar));
    formData.append('modoCorrespondencia', modoCorrespondencia);
    formData.append('pularSeJaTemImagem', String(pularSeJaTemImagem));
    return this.api.post<ProdutoImportarImagensResposta>(`${this.endpoint}/imagens/importar-lote`, formData);
  }

  adicionarFornecedor(id: number, requisicao: AdicionarFornecedorProdutoRequisicao): Observable<Resultado<{ id: number }>> {
    return this.api.post<{ id: number }>(`${this.endpoint}/${id}/fornecedores`, requisicao);
  }

  atualizarFornecedor(id: number, idFornecedorErp: number, requisicao: AtualizarFornecedorProdutoRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/fornecedores/${idFornecedorErp}`, requisicao);
  }

  definirFornecedorPrincipal(id: number, idFornecedorErp: number): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/fornecedores/${idFornecedorErp}/principal`, {});
  }

  removerFornecedor(id: number, idFornecedorErp: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpoint}/${id}/fornecedores/${idFornecedorErp}`);
  }

  importarFornecedoresEmMassa(itens: ImportarFornecedorEmMassaItem[]): Observable<Resultado<ImportarFornecedoresEmMassaResposta>> {
    return this.api.post<ImportarFornecedoresEmMassaResposta>(`${this.endpoint}/fornecedores/importar-em-massa`, { itens });
  }

  listarListasPreco(): Observable<Resultado<ListaPreco[]>> {
    return this.api.get<ListaPreco[]>(`${this.endpoint}/listas-preco`);
  }

  criarListaPreco(requisicao: CriarListaPrecoRequisicao): Observable<Resultado<{ id: number }>> {
    return this.api.post<{ id: number }>(`${this.endpoint}/listas-preco`, requisicao);
  }

  atualizarListaPreco(idLista: number, requisicao: AtualizarListaPrecoRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/listas-preco/${idLista}`, requisicao);
  }

  obterEnriquecimento(id: number, context?: HttpContext): Observable<Resultado<ProdutoEnriquecimento>> {
    return this.api.get<ProdutoEnriquecimento>(`${this.endpoint}/${id}/enriquecimento`, undefined, context);
  }

  atualizarEnriquecimento(id: number, requisicao: AtualizarEnriquecimentoProdutoRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/enriquecimento`, requisicao);
  }

  reenriquecer(id: number): Observable<Resultado<void>> {
    return this.api.post<void>(`${this.endpoint}/${id}/reenriquecer`, {});
  }

  obterTributacao(id: number): Observable<Resultado<ProdutoTributacao>> {
    return this.api.get<ProdutoTributacao>(`${this.endpoint}/${id}/tributacao`);
  }

  atualizarTributacao(id: number, requisicao: AtualizarTributacaoProdutoRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/tributacao`, requisicao);
  }

  buscarCategoriasGoogle(termo: string): Observable<OpcaoSelectBusca[]> {
    return this.api.get<{ categoria: string }[]>(`${this.endpoint}/categorias-google`, { termo, limite: 20 }).pipe(
      map(res => (res.dados ?? []).map((c, i) => ({ id: i, nome: c.categoria })))
    );
  }

  listarMarketplaces(id: number, context?: HttpContext): Observable<Resultado<MarketplaceProduto[]>> {
    return this.api.get<MarketplaceProduto[]>(`${this.endpoint}/${id}/marketplaces`, undefined, context);
  }

  definirMarketplace(id: number, codigo: string, habilitado: boolean): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/marketplaces/${codigo}`, { habilitado });
  }

  definirMarketplaceEmMassa(idsProduto: number[], marketplace: string, habilitado: boolean): Observable<Resultado<{ alterados: number }>> {
    return this.api.post<{ alterados: number }>(`${this.endpoint}/marketplaces/alterar-em-massa`, { idsProduto, marketplace, habilitado });
  }

  obterAnalise(id: number): Observable<Resultado<ProdutoAnalise>> {
    return this.api.get<ProdutoAnalise>(`${this.endpoint}/${id}/analise`);
  }
}
