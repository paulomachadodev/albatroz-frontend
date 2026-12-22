import { MotivoReconferenciaItem, OPCOES_SITUACAO_DO_ITEM, ROTULO_MOTIVO_PENDENCIA, ROTULO_STATUS_ITEM, SituacaoDoItem, StatusItemListaEscolar, StatusListaEscolar, situacaoDoItem } from '../../models/lista-escolar-status';
import { SelectModule } from 'primeng/select';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { Component, Injector, OnInit, WritableSignal, afterNextRender, computed, signal } from '@angular/core';

import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import * as XLSX from 'xlsx';
import { ListasEscolaresService } from '../../services/listas-escolares.service';
import { EscolasService } from '../../../../cadastros/escolas/services/escolas.service';
import { CategoriaListaEscolar, ListaEscolarDetalhe, ListaEscolarItem, ProdutoBusca } from '../../models/lista-escolar.model';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { OpcaoSelectBusca } from '../../../../../shared/components/select-busca/select-busca.component';
import { PT_SELECT_FILTRO } from '../../../../../shared/utils/pt-select-filtro';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { MotivoRever, ROTULO_REVER, itemDoAviso, listaTravadaPorStatus, motivoPrincipalParaRever } from '../../models/lista-escolar-revisao';
import { SpinnerComponent } from '../../../../../shared/components/spinner/spinner.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-lista-detalhe',
  standalone: true,
  imports: [FormsModule, SelectModule, BtnIconeComponent, BreadcrumbComponent, ModalComponent, SpinnerComponent],
  templateUrl: './lista-detalhe.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class ListaDetalheComponent implements OnInit {
  idLista!: number;
  carregando = signal(true);
  lista = signal<ListaEscolarDetalhe | null>(null);
  avisoAtivo = signal(0);
  listaTravada = computed(() => listaTravadaPorStatus(this.lista()?.status));
  listaLiberada = computed(() => this.lista()?.status === StatusListaEscolar.Liberada);
  liberandoLista = signal(false);
  reabrindoLista = signal(false);

  itemEmBusca = signal<number | null>(null);
  termoBusca = '';
  resultadosBusca = signal<ProdutoBusca[]>([]);
  buscandoProduto = signal(false);
  produtoEscolhido = signal<ProdutoBusca | null>(null);
  salvandoTroca = signal(false);
  itemEditando = computed(() => this.lista()?.itens.find(i => i.id === this.itemEmBusca()) ?? null);
  private debounce?: ReturnType<typeof setTimeout>;

  escolaSelecionada = signal<OpcaoSelectBusca | null>(null);
  serieSelecionada = signal<OpcaoSelectBusca | null>(null);
  salvandoEscolaSerie = signal(false);
  escolas = signal<OpcaoSelectBusca[]>([]);
  series = signal<OpcaoSelectBusca[]>([]);
  readonly ptSelectFiltro = PT_SELECT_FILTRO;

  incluindoItem = signal(false);
  novoItem = this.itemEmBranco();
  adicionandoItem = signal(false);
  private sequenciaDaBusca = 0;

  categorias = signal<CategoriaListaEscolar[]>([]);

  itensPendentesRevisao = computed(() =>
    (this.lista()?.itens ?? []).filter(i => i.pendenteRevisao).length);

  todosItensResolvidos = computed(() => {
    const l = this.lista();
    if (!l || l.itens.length === 0) return false;
    return l.itens.every(i => !i.pendenteRevisao && !i.motivoReconferencia && (i.liberado || this.semProdutoParaVender(i)));
  });

  semProdutoParaVender(item: ListaEscolarItem): boolean {
    return item.statusItem === StatusItemListaEscolar.NaoEncontrado
      || item.statusItem === StatusItemListaEscolar.SemEstoque
      || item.statusItem === StatusItemListaEscolar.NaoTemos
      || item.statusItem === StatusItemListaEscolar.AEscolher;
  }

  readonly opcoesDeSituacao = OPCOES_SITUACAO_DO_ITEM;
  readonly ptSelect = PERFIL_SELECT_PT;
  readonly situacaoDoItem = situacaoDoItem;

  ehParaEscolher(item: ListaEscolarItem): boolean {
    return item.statusItem === StatusItemListaEscolar.AEscolher;
  }

  alterarSituacao(item: ListaEscolarItem, situacao: SituacaoDoItem) {
    if (this.listaTravada()) return;
    if (situacao === situacaoDoItem(item.statusItem)) return;

    if (situacao === SituacaoDoItem.AEscolher) { this.marcarAEscolher(item); return; }
    if (situacao === SituacaoDoItem.NaoTemos) { this.marcarNaoTemos(item); return; }
    if (situacao === SituacaoDoItem.NaoVendemos) { this.marcarNaoVendemos(item); return; }

    if (item.idProduto) {
      this.usarProdutoAtual(item, item.idProduto);
      return;
    }
    this.recarregarSilencioso();
    this.abrirBuscaProduto(item);
  }

  private marcarAEscolher(item: ListaEscolarItem) {
    this.listasService.atualizarItem(this.idLista, item.id, { naoVendemos: false, aEscolher: true }).subscribe({
      next: () => {
        this.toast.sucesso('Item marcado como "a escolher". O cliente escolhe no site ou na loja.');
        this.recarregarSilencioso();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível atualizar o item.');
        this.recarregarSilencioso();
      }
    });
  }

  private usarProdutoAtual(item: ListaEscolarItem, idProduto: number) {
    this.listasService.atualizarItem(this.idLista, item.id, { idProduto, quantidade: item.quantidade, naoVendemos: false }).subscribe({
      next: () => {
        this.toast.sucesso('Item marcado como "vendemos".');
        this.recarregarSilencioso();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível atualizar o item.');
        this.recarregarSilencioso();
      }
    });
  }

  podeConfirmarItem(item: ListaEscolarItem): boolean {
    return item.pendenteRevisao || !!item.motivoReconferencia || !this.semProdutoParaVender(item);
  }

  rotuloMotivoPendencia(item: ListaEscolarItem): string {
    return item.motivoPendencia ? ROTULO_MOTIVO_PENDENCIA[item.motivoPendencia] : '';
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private listasService: ListasEscolaresService,
    private escolasService: EscolasService,
    private toast: ToastService,
    private confirm: ConfirmService,
    private injector: Injector
  ) {}

  ngOnInit() {
    this.idLista = Number(this.route.snapshot.paramMap.get('id'));
    this.avisoAtivo.set(Number(this.route.snapshot.queryParamMap.get('aviso')) || 0);
    this.carregar();
    this.carregarCategorias();
    this.carregarEscolas();
  }

  private carregarEscolas() {
    this.escolasService.listar(1, 100).subscribe({
      next: res => {
        this.escolas.set((res.dados?.dados ?? []).map(e => ({ id: e.id, nome: e.nome })));
        this.incluirSelecaoAtual(this.escolas, this.escolaSelecionada());
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível carregar as escolas.')
    });
  }

  private carregarSeries(idEscola: number) {
    this.escolasService.buscarSeries(idEscola, '').subscribe({
      next: res => {
        if (this.escolaSelecionada()?.id !== idEscola) return;
        this.series.set(res.dados ?? []);
        this.incluirSelecaoAtual(this.series, this.serieSelecionada());
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível carregar as séries.')
    });
  }

  private incluirSelecaoAtual(opcoes: WritableSignal<OpcaoSelectBusca[]>, atual: OpcaoSelectBusca | null) {
    if (atual && !opcoes().some(o => o.id === atual.id)) opcoes.update(lista => [atual, ...lista]);
  }

  private carregarCategorias() {
    this.listasService.listarCategorias().subscribe({
      next: res => this.categorias.set(res.dados ?? []),
      error: err => this.toast.erroServidor(err, 'Não foi possível carregar as categorias.')
    });
  }

  carregar() {
    this.carregando.set(true);
    this.listasService.obter(this.idLista).subscribe({
      next: res => {
        const dados = res.dados ?? null;
        this.lista.set(dados);
        if (dados) {
          this.escolaSelecionada.set(
            dados.idEscola ? { id: dados.idEscola, nome: dados.escolaNome ?? '' } : null);
          this.serieSelecionada.set(
            dados.idSerie ? { id: dados.idSerie, nome: dados.serie ?? '' } : null);
          this.incluirSelecaoAtual(this.escolas, this.escolaSelecionada());
          this.series.set([]);
          if (dados.idEscola) this.carregarSeries(dados.idEscola);
        }
        this.carregando.set(false);
        this.rolarParaPrimeiroDoAviso();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar a lista.');
        this.carregando.set(false);
      }
    });
  }

  private rolarParaPrimeiroDoAviso() {
    const aviso = this.avisoAtivo();
    const primeiro = aviso ? this.lista()?.itens.find(i => itemDoAviso(i, aviso)) : undefined;
    if (!primeiro) return;
    afterNextRender(() => {
      document.getElementById(`item-${primeiro.id}`)?.scrollIntoView({ block: 'center' });
    }, { injector: this.injector });
  }

  motivoRever(item: ListaEscolarItem): MotivoRever | null {
    return motivoPrincipalParaRever(item);
  }

  rotuloRever(item: ListaEscolarItem): string {
    const motivo = motivoPrincipalParaRever(item);
    return motivo ? ROTULO_REVER[motivo] : '';
  }

  dicaRever(item: ListaEscolarItem): string {
    switch (motivoPrincipalParaRever(item)) {
      case MotivoRever.TrocarSimilar: return 'Estoque não cobre a quantidade — troque o produto ou confirme';
      case MotivoRever.EmFalta: return 'Produto em falta — confira se já voltou ao estoque';
      case MotivoRever.PrecoMudou: return 'Preço mudou de ' + this.formatarReais(item.precoAnterior) + ' para ' + this.formatarReais(item.precoUnitario);
      case MotivoRever.PendenciaLeitura: return this.rotuloMotivoPendencia(item);
      default: return '';
    }
  }

  classeLinha(item: ListaEscolarItem): string {
    const aviso = this.avisoAtivo();
    if (aviso && itemDoAviso(item, aviso)) return 'bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-100/70 dark:hover:bg-amber-900/40';
    if (motivoPrincipalParaRever(item)) return 'bg-amber-50 dark:bg-amber-900/10 hover:bg-amber-100/50 dark:hover:bg-amber-900/20';
    return 'hover:bg-slate-50 dark:hover:bg-slate-800/30';
  }

  private recarregarSilencioso() {
    this.listasService.obter(this.idLista).subscribe({
      next: res => this.lista.set(res.dados ?? null),
      error: err => this.toast.erroServidor(err, 'Não foi possível atualizar a lista.')
    });
  }

  aoSelecionarEscola(idEscola: number) {
    if (idEscola === this.escolaSelecionada()?.id) return;
    this.escolaSelecionada.set(this.escolas().find(e => e.id === idEscola) ?? null);
    this.serieSelecionada.set(null);
    this.series.set([]);
    this.carregarSeries(idEscola);
  }

  aoSelecionarSerie(idSerie: number) {
    this.serieSelecionada.set(this.series().find(s => s.id === idSerie) ?? null);
  }

  salvarEscolaSerie() {
    if (this.listaTravada()) return;
    this.salvandoEscolaSerie.set(true);
    this.listasService.atualizarLista(this.idLista, {
      idEscola: this.escolaSelecionada()?.id,
      idSerie: this.serieSelecionada()?.id
    }).subscribe({
      next: () => {
        this.salvandoEscolaSerie.set(false);
        this.toast.sucesso('Escola/série atualizada.');
        this.carregar();
      },
      error: err => {
        this.salvandoEscolaSerie.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar.');
      }
    });
  }

  cancelar() {
    this.router.navigate(['/cotacoes/listas-escolares']);
  }

  async liberarLista() {
    const confirmado = await this.confirm.confirmar(
      'Liberar essa lista?',
      'O orçamento passa a valer pra qualquer cliente que perguntar por ele, e quem já solicitou é notificado automaticamente.',
      { textoConfirmar: 'Liberar' }
    );
    if (!confirmado) return;

    this.liberandoLista.set(true);
    this.listasService.liberarLista(this.idLista).subscribe({
      next: () => {
        this.toast.info('Liberando lista...', 'Gerando o PDF em segundo plano — a tela atualiza sozinha quando terminar.');
        this.liberandoLista.set(false);
        this.carregar();
        this.aguardarLiberacao();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível liberar a lista.');
        this.liberandoLista.set(false);
      }
    });
  }

  private aguardarLiberacao(tentativas = 0) {
    const MAX_TENTATIVAS = 40;
    setTimeout(() => {
      this.listasService.obter(this.idLista).subscribe({
        next: res => {
          const dados = res.dados ?? null;
          this.lista.set(dados);

          if (dados?.status === StatusListaEscolar.Liberando && tentativas < MAX_TENTATIVAS) {
            this.aguardarLiberacao(tentativas + 1);
            return;
          }

          if (dados?.status === StatusListaEscolar.Liberada) {
            this.toast.sucesso('Lista liberada.', 'PDF gerado — contatos que já solicitaram serão notificados automaticamente.');
          } else if (dados?.status === StatusListaEscolar.Liberando) {
            this.toast.erro('Liberação demorando demais', 'Ainda processando — atualize a página em alguns minutos pra conferir.');
          } else {
            this.toast.erro('Falha ao liberar', 'Não foi possível gerar o PDF do orçamento. Tente liberar de novo.');
          }
        },
        error: () => void 0
      });
    }, 3000);
  }

  editarLista() {
    this.reabrindoLista.set(true);
    this.listasService.reabrirEdicao(this.idLista).subscribe({
      next: () => {
        this.toast.sucesso('Lista reaberta pra edição — cliente só recebe de novo quando você liberar.');
        this.reabrindoLista.set(false);
        this.carregar();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível reabrir a lista.');
        this.reabrindoLista.set(false);
      }
    });
  }

  exportarExcel() {
    const l = this.lista();
    if (!l) return;

    const linhas = l.itens.map(i => ({
      'Solicitado na lista': i.descricaoNaLista,
      'Marca': i.marcaNaLista ?? '',
      'SKU': i.codigoProduto ?? '',
      'Produto na loja': i.nomeProduto ?? '',
      'Qtd': i.quantidade,
      'Preço unit.': i.precoUnitario ?? 0,
      'Subtotal': i.subtotal ?? 0,
      'Status': ROTULO_STATUS_ITEM[i.statusItem],
      'Liberado': i.liberado ? 'Sim' : 'Não'
    }));

    const planilha = XLSX.utils.json_to_sheet(linhas);
    const livro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(livro, planilha, 'Itens');
    XLSX.writeFile(livro, `lista-escolar-${l.id}.xlsx`);
  }

  baixarPdf() {
    const url = this.lista()?.pdfCotacaoUrl;
    if (url) window.open(url, '_blank');
  }

  abrirBuscaProduto(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    this.itemEmBusca.set(item.id);
    this.produtoEscolhido.set(null);
    this.termoBusca = '';
    this.resultadosBusca.set([]);
    this.carregarResultados('', item.id);
  }

  private carregarResultados(termo: string, idItem?: number) {
    const sequencia = ++this.sequenciaDaBusca;
    this.buscandoProduto.set(true);
    this.listasService.buscarProdutos(termo, termo ? undefined : idItem).subscribe({
      next: res => {
        if (sequencia !== this.sequenciaDaBusca) return;
        this.resultadosBusca.set(res.dados ?? []);
        this.buscandoProduto.set(false);
      },
      error: () => {
        if (sequencia === this.sequenciaDaBusca) this.buscandoProduto.set(false);
      }
    });
  }

  private limparResultados() {
    this.sequenciaDaBusca++;
    this.resultadosBusca.set([]);
    this.buscandoProduto.set(false);
  }

  abrirNovoItem() {
    if (this.listaTravada()) return;
    this.novoItem = this.itemEmBranco();
    this.itemEmBusca.set(null);
    this.produtoEscolhido.set(null);
    this.termoBusca = '';
    this.limparResultados();
    this.incluindoItem.set(true);
  }

  fecharBuscaProduto() {
    if (this.debounce) clearTimeout(this.debounce);
    this.itemEmBusca.set(null);
    this.incluindoItem.set(false);
    this.produtoEscolhido.set(null);
    this.limparResultados();
  }

  escolherProduto(produto: ProdutoBusca) {
    this.produtoEscolhido.set(produto);
  }

  confirmarTroca() {
    const item = this.itemEditando();
    const produto = this.produtoEscolhido();
    if (!item || !produto) return;
    this.selecionarProduto(item, produto);
  }

  aoDigitarBusca(valor: string) {
    this.termoBusca = valor;
    if (this.debounce) clearTimeout(this.debounce);

    const idItem = this.itemEmBusca() ?? undefined;
    if (idItem === undefined && !this.incluindoItem()) return;

    const termo = valor.trim();
    const termoValido = termo.length >= 2;
    if (!termoValido && idItem === undefined) {
      this.limparResultados();
      return;
    }
    this.debounce = setTimeout(
      () => this.carregarResultados(termoValido ? termo : '', idItem),
      termoValido ? 300 : 0);
  }

  selecionarProduto(item: ListaEscolarItem, produto: ProdutoBusca) {
    if (this.listaTravada()) return;
    this.salvandoTroca.set(true);
    this.listasService.atualizarItem(this.idLista, item.id, {
      idProduto: produto.id,
      quantidade: item.quantidade,
      naoVendemos: false
    }).subscribe({
      next: () => {
        this.salvandoTroca.set(false);
        this.toast.sucesso('Produto atualizado.');
        this.fecharBuscaProduto();
        this.recarregarSilencioso();
      },
      error: err => {
        this.salvandoTroca.set(false);
        this.toast.erroServidor(err, 'Não foi possível trocar o produto.');
      }
    });
  }

  alterarQuantidade(item: ListaEscolarItem, novaQtd: number) {
    if (this.listaTravada()) return;
    if (!novaQtd || novaQtd < 1) return;
    this.listasService.atualizarItem(this.idLista, item.id, {
      quantidade: novaQtd,
      naoVendemos: false
    }).subscribe({
      next: () => this.recarregarSilencioso(),
      error: err => this.toast.erroServidor(err, 'Não foi possível ajustar a quantidade.')
    });
  }

  alterarCategoria(item: ListaEscolarItem, novaCategoria: string) {
    if (this.listaTravada()) return;
    const nome = novaCategoria.trim();
    if (!nome || nome === item.categoriaItem) return;
    this.listasService.atualizarItem(this.idLista, item.id, {
      naoVendemos: false,
      categoriaNome: nome
    }).subscribe({
      next: () => {
        this.recarregarSilencioso();
        this.carregarCategorias();
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível alterar a categoria.')
    });
  }

  marcarNaoTemos(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    this.listasService.atualizarItem(this.idLista, item.id, {
      naoVendemos: false,
      naoTemos: true
    }).subscribe({
      next: () => {
        this.toast.sucesso('Item marcado como "não temos". A lista vai avisar quando o produto voltar ao estoque.');
        this.recarregarSilencioso();
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível atualizar o item.')
    });
  }

  marcarNaoVendemos(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    this.listasService.atualizarItem(this.idLista, item.id, {
      naoVendemos: true
    }).subscribe({
      next: () => {
        this.toast.sucesso('Item marcado como "não vendemos".');
        this.recarregarSilencioso();
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível atualizar o item.')
    });
  }

  liberarItem(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    this.listasService.liberarItem(this.idLista, item.id).subscribe({
      next: () => this.recarregarSilencioso(),
      error: err => this.toast.erroServidor(err, 'Não foi possível liberar o item.')
    });
  }

  desliberarItem(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    this.listasService.desliberarItem(this.idLista, item.id).subscribe({
      next: () => this.recarregarSilencioso(),
      error: err => this.toast.erroServidor(err, 'Não foi possível desfazer a liberação do item.')
    });
  }

  async excluirItem(item: ListaEscolarItem) {
    if (this.listaTravada()) return;
    const confirmado = await this.confirm.confirmar(
      `Excluir "${item.descricaoNaLista}" da lista?`,
      'Essa ação não pode ser desfeita.',
      { textoConfirmar: 'Excluir' }
    );
    if (!confirmado) return;

    this.listasService.excluirItem(this.idLista, item.id).subscribe({
      next: () => {
        this.toast.sucesso('Item excluído.');
        this.recarregarSilencioso();
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível excluir o item.')
    });
  }

  private itemEmBranco() {
    return { descricaoNaLista: '', categoriaNome: '', quantidade: 1 };
  }

  novoItemCompleto(): boolean {
    return !!this.novoItem.descricaoNaLista.trim()
      && !!this.novoItem.categoriaNome.trim()
      && this.novoItem.quantidade >= 1
      && this.produtoEscolhido() !== null;
  }

  adicionarItem() {
    if (this.listaTravada()) return;
    const produto = this.produtoEscolhido();
    if (!produto || !this.novoItemCompleto()) return;

    this.adicionandoItem.set(true);
    this.listasService.adicionarItem(this.idLista, { ...this.novoItem, idProduto: produto.id }).subscribe({
      next: () => {
        this.toast.sucesso('Item adicionado.');
        this.adicionandoItem.set(false);
        this.fecharBuscaProduto();
        this.recarregarSilencioso();
        this.carregarCategorias();
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível adicionar o item.');
        this.adicionandoItem.set(false);
      }
    });
  }

  readonly statusLista = StatusListaEscolar;
  readonly statusItem = StatusItemListaEscolar;
  readonly motivoReconferencia = MotivoReconferenciaItem;

  rotuloStatusItem(status: StatusItemListaEscolar): string {
    return ROTULO_STATUS_ITEM[status];
  }

  classeStatusItem(status: StatusItemListaEscolar): string {
    const mapa: Record<number, string> = {
      [StatusItemListaEscolar.Encontrado]:       'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
      [StatusItemListaEscolar.NaoEncontrado]:    'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400',
      [StatusItemListaEscolar.MarcaSubstituida]: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
      [StatusItemListaEscolar.SemEstoque]:       'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
      [StatusItemListaEscolar.NaoTemos]:         'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
      [StatusItemListaEscolar.AEscolher]:        'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'
    };
    return mapa[status] ?? 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400';
  }

  dicaItemLista(item: ListaEscolarItem): string {
    const linhas = [item.descricaoNaLista];
    if (item.marcaNaLista) linhas.push(`Marca: ${item.marcaNaLista}`);
    if (item.linhaOriginal && item.linhaOriginal !== item.descricaoNaLista) linhas.push(`Na lista: ${item.linhaOriginal}`);
    return linhas.join('\n');
  }

  formatarReais(valor?: number): string {
    return (valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}
