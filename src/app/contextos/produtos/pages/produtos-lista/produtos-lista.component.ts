import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import * as XLSX from 'xlsx';
import { exportarPlanilha } from '../../../../shared/utils/exportar-planilha';
import { ProdutosService, ProdutoFiltro } from '../../services/produtos.service';
import { CanalPublicacao, ProdutoResumo, ProdutoSelecionavel, SituacaoPublicacao } from '../../models/produto.model';
import { AlterarProdutoEmMassaItem, AlterarProdutoEmMassaItemResposta, ImportarFornecedorEmMassaItemResposta, ResultadoDaLinha } from '../../dtos/produto-resposta.dto';
import { decodificarCsv, dividirEmBlocos, LARGURAS_DA_PLANILHA, lerPlanilhaEmMassa, montarLinhasDaPlanilha } from '../../utils/planilha-em-massa';
import { concatMap, from } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { Ordenacao, ThOrdenavelComponent } from '../../../../shared/components/th-ordenavel/th-ordenavel.component';
import { MenuDropdownComponent } from '../../../../shared/components/menu-dropdown/menu-dropdown.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { BtnIconeComponent } from '../../../../shared/components/btn-icone/btn-icone.component';
import { SelectBuscaComponent, OpcaoSelectBusca } from '../../../../shared/components/select-busca/select-busca.component';
import { SelectCategoriaMultiComponent } from '../../../../shared/components/select-categoria-multi/select-categoria-multi.component';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { LeitorCodigoBarrasComponent } from '../../../../shared/components/leitor-codigo-barras/leitor-codigo-barras.component';
import { MarcasService } from '../../services/marcas.service';
import { ContatosService } from '../../../cadastros/contatos/services/contatos.service';
import { ThumbImagemProdutoComponent } from '../../components/thumb-imagem-produto/thumb-imagem-produto.component';
import { EnvioImagensProdutoService, ImagensDoProdutoAlteradas } from '../../services/envio-imagens-produto.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PT_MULTISELECT } from '../../../../shared/utils/pt-multiselect';

const PT_TOGGLE_SELECIONAR_TODOS = {
  root: 'inline-flex items-center cursor-pointer align-middle',
  input: 'absolute opacity-0 w-0 h-0',
  slider: ({ instance }: { instance: { checked(): boolean } }) =>
    'relative inline-block w-9 h-5 rounded-full transition-colors ' + (instance.checked() ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'),
  handle: ({ instance }: { instance: { checked(): boolean } }) =>
    'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ' + (instance.checked() ? 'translate-x-4' : '')
};

const LINHAS_POR_ENVIO = 500;

const OPCOES_CURVA_ABC = [
  { valor: 'A', rotulo: 'A' },
  { valor: 'B', rotulo: 'B' },
  { valor: 'C', rotulo: 'C' },
  { valor: 'Sem Venda', rotulo: 'Sem venda' }
];

interface LinhaPlanilhaFornecedores {
  Codigo: string;
  CodigoFornecedor: string;
  CodigoNoFornecedor: string;
}

@Component({
  selector: 'app-produtos-lista',
  standalone: true,
  imports: [RouterLink, FormsModule, MultiSelectModule, ToggleSwitchModule, ListagemPaginadaComponent, PageHeaderComponent, ThOrdenavelComponent, MenuDropdownComponent, ModalComponent, BtnIconeComponent, SelectBuscaComponent, SelectCategoriaMultiComponent, BreadcrumbComponent, LeitorCodigoBarrasComponent, ThumbImagemProdutoComponent],
  templateUrl: './produtos-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class ProdutosListaComponent implements OnInit {
  private readonly auth = inject(AuthService);
  readonly podeAlterarEmMassa = this.auth.temPermissao('produtos_massa:editar');
  readonly podeRevisarImagens = this.auth.temPermissao('produtos_massa:ler');
  readonly podeVerMarcas = this.auth.temPermissao('marcas:ler');
  readonly podeVerDiagnosticoSeo = this.auth.temPermissao('produtos_web:ler');
  readonly podeEditarFotos = this.auth.temPermissao('produtos_web:editar');

  carregando = signal(true);
  itens = signal<ProdutoResumo[]>([]);
  totalRegistros = signal(0);
  paginaAtual = signal(1);
  totalPaginas = signal(1);
  tamanhoPagina = signal(10);
  ordenacaoAtual = signal<Ordenacao | null>(null);

  filtro: ProdutoFiltro = { situacao: 'A' };
  marcaFiltro = signal<OpcaoSelectBusca | null>(null);
  fornecedorFiltro = signal<OpcaoSelectBusca | null>(null);
  categoriasSelecionadas: string[] = [];

  buscarMarcas = (termo: string) => this.marcasService.buscar(termo);
  buscarFornecedores = (termo: string) => this.contatosService.buscar(termo, 'Fornecedor');

  leitorAberto = signal(false);
  buscandoPorCodigo = signal(false);

  selecionados = new Map<number, ProdutoSelecionavel>();
  readonly situacaoPublicacao = SituacaoPublicacao;
  qtdSelecionados = signal(0);
  selecionandoTodos = signal(false);
  readonly ptToggleTodos = PT_TOGGLE_SELECIONAR_TODOS;
  readonly opcoesCurvaAbc = OPCOES_CURVA_ABC;
  readonly multiselectPt = PT_MULTISELECT;

  modalMassaAberto = signal(false);
  processandoMassa = signal(false);
  baixandoPlanilha = signal(false);
  progressoMassa = signal('');
  linhasComDestaque = computed(() =>
    (this.resultadoMassa() ?? []).filter(item => item.resultado !== ResultadoDaLinha.SemMudanca));
  readonly resultadoDaLinha = ResultadoDaLinha;
  resultadoMassa = signal<AlterarProdutoEmMassaItemResposta[] | null>(null);

  modalMarketplaceAberto = signal(false);
  processandoMarketplace = signal(false);
  marketplaceEscolhido: CanalPublicacao | 'todos' = 'google';
  marketplaceHabilitar = true;

  modalFornecedoresAberto = signal(false);
  processandoFornecedores = signal(false);
  resultadoFornecedores = signal<ImportarFornecedorEmMassaItemResposta[] | null>(null);

  constructor(
    private produtosService: ProdutosService,
    private marcasService: MarcasService,
    private contatosService: ContatosService,
    private toast: ToastService,
    private confirm: ConfirmService,
    private router: Router
  ) {
    inject(EnvioImagensProdutoService).alteradas$
      .pipe(takeUntilDestroyed())
      .subscribe(alteracao => this.aoAlterarImagens(alteracao));
  }

  private sequenciaDaCarga = 0;

  ngOnInit() {
    const estado = this.produtosService.estadoLista;
    if (estado) {
      this.filtro = { ...estado.filtro };
      this.categoriasSelecionadas = estado.filtro.categoriasRaiz ?? [];
      this.tamanhoPagina.set(estado.tamanhoPagina);
      this.marcaFiltro.set(estado.marcaSelecionada ?? null);
      this.fornecedorFiltro.set(estado.fornecedorSelecionado ?? null);
      if (this.filtro.ordenarPor && this.filtro.direcao) {
        this.ordenacaoAtual.set({ campo: this.filtro.ordenarPor, direcao: this.filtro.direcao });
      }
      this.carregar(estado.pagina);
    } else {
      this.carregar();
    }
  }

  private salvarEstado(pagina: number) {
    this.produtosService.estadoLista = {
      filtro: { ...this.filtro },
      pagina,
      tamanhoPagina: this.tamanhoPagina(),
      marcaSelecionada: this.marcaFiltro(),
      fornecedorSelecionado: this.fornecedorFiltro()
    };
  }

  carregar(pagina = 1) {
    this.carregando.set(true);
    this.salvarEstado(pagina);
    this.buscarPagina(pagina, this.filtro);
  }

  private recarregarSemPiscar() {
    const estado = this.produtosService.estadoLista;
    if (estado) this.buscarPagina(estado.pagina, estado.filtro);
  }

  private buscarPagina(pagina: number, filtro: ProdutoFiltro) {
    const sequencia = ++this.sequenciaDaCarga;
    this.produtosService.listar({ pagina, tamanho: this.tamanhoPagina() }, filtro).subscribe({
      next: res => {
        if (sequencia !== this.sequenciaDaCarga) return;
        const itens = res.dados?.dados ?? [];
        if (itens.length === 0 && pagina > 1) {
          this.carregar(pagina - 1);
          return;
        }
        this.itens.set(itens);
        this.totalRegistros.set(res.dados?.totalRegistros ?? 0);
        this.paginaAtual.set(res.dados?.paginaAtual ?? 1);
        this.totalPaginas.set(res.dados?.totalPaginas ?? 1);
        this.carregando.set(false);
      },
      error: err => {
        if (sequencia !== this.sequenciaDaCarga) return;
        this.toast.erroServidor(err, 'Não foi possível carregar os produtos.');
        this.carregando.set(false);
      }
    });
  }

  aplicarFiltros() {
    this.limparSelecao();
    this.filtro.curvaAbc = this.filtro.curvaAbc?.length ? this.filtro.curvaAbc : undefined;
    this.filtro.idMarca = this.marcaFiltro()?.id;
    this.filtro.idFornecedor = this.fornecedorFiltro()?.id;
    this.filtro.categoriasRaiz = this.categoriasSelecionadas.length > 0 ? this.categoriasSelecionadas : undefined;
    this.carregar(1);
  }

  limparFiltros() {
    this.limparSelecao();
    this.filtro = { situacao: 'A' };
    this.marcaFiltro.set(null);
    this.fornecedorFiltro.set(null);
    this.categoriasSelecionadas = [];
    this.ordenacaoAtual.set(null);
    this.carregar(1);
  }

  abrirLeitor() {
    this.leitorAberto.set(true);
  }

  fecharLeitor() {
    this.leitorAberto.set(false);
  }

  aoLerCodigoBarras(codigo: string) {
    if (this.buscandoPorCodigo()) return;
    this.buscandoPorCodigo.set(true);
    this.produtosService.listar({ pagina: 1, tamanho: 1 }, { texto: codigo, situacao: 'A' }).subscribe({
      next: res => {
        this.buscandoPorCodigo.set(false);
        const produto = (res.dados?.dados ?? [])[0] ?? null;
        if (produto) {
          this.leitorAberto.set(false);
          this.router.navigate(['/produtos', produto.id]);
        } else {
          this.toast.erro(`Código "${codigo}" não encontrado.`);
        }
      },
      error: err => {
        this.buscandoPorCodigo.set(false);
        this.toast.erroServidor(err, 'Não foi possível buscar o produto.');
      }
    });
  }

  aoOrdenar(ordenacao: Ordenacao) {
    this.ordenacaoAtual.set(ordenacao);
    this.filtro.ordenarPor = ordenacao.campo;
    this.filtro.direcao = ordenacao.direcao;
    this.carregar(1);
  }

  aoMudarPagina(pagina: number) {
    this.carregar(pagina);
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  abrirDetalhe(item: ProdutoResumo) {
    this.router.navigate(['/produtos', item.id]);
  }

  abrirDetalheAba(item: ProdutoResumo, aba: string) {
    this.router.navigate(['/produtos', item.id], { queryParams: { aba } });
  }

  private aoAlterarImagens(alteracao: ImagensDoProdutoAlteradas) {
    if (this.deixouDeAtenderAoFiltro(alteracao)) {
      this.selecionados.delete(alteracao.idProduto);
      this.qtdSelecionados.set(this.selecionados.size);
      this.recarregarSemPiscar();
      return;
    }
    this.itens.update(itens => itens.map(item => item.id === alteracao.idProduto
      ? {
          ...item,
          urlImagemPrincipal: alteracao.urlImagemPrincipal,
          quantidadeImagens: alteracao.quantidadeImagens,
          temImagem: alteracao.quantidadeImagens > 0
        }
      : item));
  }

  private deixouDeAtenderAoFiltro(alteracao: ImagensDoProdutoAlteradas): boolean {
    return this.produtosService.estadoLista?.filtro.temImagem === false && alteracao.quantidadeImagens > 0;
  }

  irParaImportar() {
    this.router.navigate(['/produtos/importar-imagens']);
  }

  async migrarImagensTinyParaR2() {
    const confirmado = await this.confirm.confirmar(
      'Migrar imagens do Tiny pro R2?',
      'Processa em background TODOS os produtos ainda não migrados: recorta/converte cada imagem tiny e grava uma cópia origem=erp no R2, inativando a original. Pode demorar — acompanhe pelo Hangfire/Seq.',
      { textoConfirmar: 'Migrar' }
    );
    if (!confirmado) return;

    this.produtosService.migrarImagensTinyParaR2().subscribe({
      next: () => this.toast.sucesso('Migração iniciada em background.'),
      error: err => this.toast.erroServidor(err, 'Não foi possível iniciar a migração.')
    });
  }

  async excluirTodasImagens(item: ProdutoResumo) {
    if (!this.podeEditarFotos) return;
    const confirmado = await this.confirm.confirmar(
      'Excluir todas as imagens deste produto?',
      undefined,
      { textoConfirmar: 'Excluir' }
    );
    if (!confirmado) return;

    this.produtosService.excluirTodasImagens(item.id).subscribe({
      next: () => {
        this.toast.sucesso('Imagens excluídas.');
        this.carregar(this.paginaAtual());
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível excluir as imagens do produto.')
    });
  }

  estaSelecionado(item: ProdutoResumo): boolean {
    return this.selecionados.has(item.id);
  }

  aoAlternarSelecao(item: ProdutoResumo, marcado: boolean) {
    if (marcado) this.selecionados.set(item.id, item);
    else this.selecionados.delete(item.id);
    this.qtdSelecionados.set(this.selecionados.size);
  }

  limparSelecao() {
    this.selecionados.clear();
    this.qtdSelecionados.set(0);
  }

  todosSelecionados(): boolean {
    return this.totalRegistros() > 0 && this.qtdSelecionados() === this.totalRegistros();
  }

  aoAlternarTodos(marcado: boolean) {
    if (!marcado) {
      this.limparSelecao();
      return;
    }
    this.selecionandoTodos.set(true);
    this.produtosService.listarSelecao(this.produtosService.estadoLista?.filtro ?? this.filtro).subscribe({
      next: res => {
        this.limparSelecao();
        for (const item of res.dados ?? []) {
          this.selecionados.set(item.id, item);
        }
        this.qtdSelecionados.set(this.selecionados.size);
        this.selecionandoTodos.set(false);
      },
      error: err => {
        this.selecionandoTodos.set(false);
        this.toast.erroServidor(err, 'Não foi possível selecionar todos os produtos do filtro.');
      }
    });
  }

  abrirAlterarEmMassa() {
    this.resultadoMassa.set(null);
    this.modalMassaAberto.set(true);
  }

  fecharModalMassa() {
    this.modalMassaAberto.set(false);
  }

  abrirMarketplaceEmMassa() {
    if (this.selecionados.size === 0) {
      this.toast.erro('Selecione ao menos um produto na listagem.');
      return;
    }
    this.marketplaceEscolhido = 'google';
    this.marketplaceHabilitar = true;
    this.modalMarketplaceAberto.set(true);
  }

  fecharModalMarketplace() {
    this.modalMarketplaceAberto.set(false);
  }

  aplicarMarketplaceEmMassa() {
    const ids = Array.from(this.selecionados.keys());
    this.processandoMarketplace.set(true);
    this.produtosService.definirMarketplaceEmMassa(ids, this.marketplaceEscolhido, this.marketplaceHabilitar).subscribe({
      next: res => {
        this.processandoMarketplace.set(false);
        this.modalMarketplaceAberto.set(false);
        this.toast.sucesso(`${res.dados?.alterados ?? 0} marcação(ões) atualizada(s).`);
        this.limparSelecao();
        if (this.produtosService.estadoLista?.filtro.publicacaoSituacao) this.recarregarSemPiscar();
      },
      error: err => {
        this.processandoMarketplace.set(false);
        this.toast.erroServidor(err, 'Não foi possível atualizar os produtos.');
      }
    });
  }

  baixarPlanilhaMassa() {
    this.baixandoPlanilha.set(true);
    this.produtosService.exportarPlanilhaEmMassa(Array.from(this.selecionados.keys())).subscribe({
      next: res => {
        this.baixandoPlanilha.set(false);
        exportarPlanilha(montarLinhasDaPlanilha(res.dados ?? []), 'produtos-alterar-em-massa', 'Produtos', 'xlsx', LARGURAS_DA_PLANILHA);
      },
      error: err => {
        this.baixandoPlanilha.set(false);
        this.toast.erroServidor(err, 'Não foi possível gerar a planilha.');
      }
    });
  }

  aoSelecionarPlanilhaMassa(event: Event) {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    arquivo.arrayBuffer().then(buffer => {
      input.value = '';
      const leitura = lerPlanilhaEmMassa(this.lerTabela(buffer, arquivo.name));
      if ('erro' in leitura) {
        this.toast.erro(leitura.erro);
        return;
      }
      this.enviarPlanilhaMassa(leitura.itens);
    });
  }

  contarLinhas(resultado: ResultadoDaLinha): number {
    return (this.resultadoMassa() ?? []).filter(item => item.resultado === resultado).length;
  }

  private enviarPlanilhaMassa(itens: AlterarProdutoEmMassaItem[]) {
    const recebidos: AlterarProdutoEmMassaItemResposta[] = [];
    this.processandoMassa.set(true);
    this.progressoMassa.set(`0 de ${itens.length}`);

    from(dividirEmBlocos(itens, LINHAS_POR_ENVIO))
      .pipe(concatMap(bloco => this.produtosService.alterarEmMassa(bloco)))
      .subscribe({
        next: res => {
          recebidos.push(...(res.dados?.itens ?? []));
          this.progressoMassa.set(`${recebidos.length} de ${itens.length}`);
        },
        error: err => {
          this.toast.erroServidor(err, `O envio parou após ${recebidos.length} de ${itens.length} linhas. Envie a planilha novamente.`);
          this.concluirEnvioMassa(recebidos.length > 0 ? recebidos : null);
        },
        complete: () => this.concluirEnvioMassa(recebidos)
      });
  }

  private concluirEnvioMassa(resultado: AlterarProdutoEmMassaItemResposta[] | null) {
    this.processandoMassa.set(false);
    this.resultadoMassa.set(resultado);
    if (!resultado) return;
    this.limparSelecao();
    this.carregar(this.paginaAtual());
  }

  private lerTabela(buffer: ArrayBuffer, nomeArquivo: string): unknown[][] {
    const livro = nomeArquivo.toLowerCase().endsWith('.csv')
      ? XLSX.read(decodificarCsv(buffer), { type: 'string', raw: true })
      : XLSX.read(buffer, { type: 'array' });
    return XLSX.utils.sheet_to_json<unknown[]>(livro.Sheets[livro.SheetNames[0]], { header: 1, defval: '' });
  }

  abrirImportarFornecedores() {
    this.resultadoFornecedores.set(null);
    this.modalFornecedoresAberto.set(true);
  }

  fecharModalFornecedores() {
    this.modalFornecedoresAberto.set(false);
  }

  baixarPlanilhaFornecedores(formato: 'xlsx' | 'csv') {
    const linhas: LinhaPlanilhaFornecedores[] = [{ Codigo: '', CodigoFornecedor: '', CodigoNoFornecedor: '' }];
    exportarPlanilha(linhas, 'produtos-importar-fornecedores', 'Fornecedores', formato);
  }

  aoSelecionarPlanilhaFornecedores(event: Event) {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    arquivo.arrayBuffer().then(buffer => {
      const linhas = this.lerPlanilha<LinhaPlanilhaFornecedores>(buffer, arquivo.name);

      const itens = linhas
        .filter(l => (l.Codigo ?? '').toString().trim().length > 0 && (l.CodigoFornecedor ?? '').toString().trim().length > 0)
        .map(l => ({
          codigo: l.Codigo.toString().trim(),
          codigoFornecedor: l.CodigoFornecedor.toString().trim(),
          codigoNoFornecedor: l.CodigoNoFornecedor ? l.CodigoNoFornecedor.toString().trim() || null : null
        }));

      if (itens.length === 0) {
        this.toast.erro('Planilha vazia ou sem colunas Código/CodigoFornecedor.');
        input.value = '';
        return;
      }

      this.processandoFornecedores.set(true);
      this.produtosService.importarFornecedoresEmMassa(itens).subscribe({
        next: res => {
          this.processandoFornecedores.set(false);
          this.resultadoFornecedores.set(res.dados?.itens ?? []);
        },
        error: err => {
          this.processandoFornecedores.set(false);
          this.toast.erroServidor(err, 'Não foi possível processar a planilha.');
        }
      });

      input.value = '';
    });
  }

  private lerPlanilha<T>(buffer: ArrayBuffer, nomeArquivo: string): T[] {
    if (nomeArquivo.toLowerCase().endsWith('.csv')) {
      const texto = new TextDecoder('utf-8').decode(buffer);
      const livro = XLSX.read(texto, { type: 'string' });
      return XLSX.utils.sheet_to_json<T>(livro.Sheets[livro.SheetNames[0]]);
    }
    const livro = XLSX.read(buffer, { type: 'array' });
    return XLSX.utils.sheet_to_json<T>(livro.Sheets[livro.SheetNames[0]]);
  }

  rotuloTipo(tipo: string): string {
    const mapa: Record<string, string> = { simples: 'Simples', kit: 'Kit', variacao: 'Variação' };
    return mapa[tipo] ?? tipo;
  }

  classeTipo(tipo: string): string {
    const mapa: Record<string, string> = {
      simples: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
      kit: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
      variacao: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
    };
    return mapa[tipo] ?? 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  }

  rotuloSituacao(situacao: string): string {
    const mapa: Record<string, string> = { A: 'Ativo', I: 'Inativo', E: 'Excluído' };
    return mapa[situacao] ?? situacao;
  }

  classeSituacao(situacao: string): string {
    const mapa: Record<string, string> = {
      A: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
      I: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
      E: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
    };
    return mapa[situacao] ?? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300';
  }

  classeCurvaAbc(curva?: string): string {
    const mapa: Record<string, string> = {
      A: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
      B: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
      C: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
    };
    return curva ? (mapa[curva] ?? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400') : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';
  }

  formatarReais(valor?: number): string {
    if (valor == null) return '-';
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  formatarNumero(valor?: number): string {
    if (valor == null) return '-';
    return valor.toLocaleString('pt-BR');
  }
}
