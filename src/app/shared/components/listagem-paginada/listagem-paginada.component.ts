import { AfterViewInit, Component, ContentChild, ElementRef, OnDestroy, TemplateRef, input, output, signal, viewChild } from '@angular/core';
import { CommonModule, NgTemplateOutlet } from '@angular/common';

const ALTURA_MAX_UMA_LINHA_PX = 100;
const TRECHO_LONGO_SEM_ESPACO = /\S{21,}/;

@Component({
  selector: 'app-listagem-paginada',
  standalone: true,
  imports: [CommonModule, NgTemplateOutlet],
  templateUrl: './listagem-paginada.component.html',
  host: { class: 'block' }
})
export class ListagemPaginadaComponent<T> implements AfterViewInit, OnDestroy {
  itens = input.required<T[]>();
  identificarPor = input<((item: T) => unknown) | null>(null);
  carregando = input<boolean>(false);
  totalRegistros = input<number>(0);
  paginaAtual = input<number>(1);
  totalPaginas = input<number>(1);
  tamanhoPagina = input<number>(10);
  exibirFiltros = input(true);
  exibirPaginacao = input(true);
  opcoesTamanhoPagina = input<number[]>([10, 50, 100]);
  tituloVazio = input<string>('Nenhum registro encontrado');

  paginaMudou = output<number>();
  tamanhoPaginaMudou = output<number>();

  @ContentChild('cabecalho', { read: TemplateRef }) cabecalhoTpl?: TemplateRef<unknown>;
  @ContentChild('linha', { read: TemplateRef }) linhaTpl!: TemplateRef<unknown>;
  @ContentChild('linhaMobile', { read: TemplateRef }) linhaMobileTpl?: TemplateRef<unknown>;

  filtrosWrapper = viewChild<ElementRef<HTMLDivElement>>('filtrosWrapper');
  corpoTabela = viewChild<ElementRef<HTMLTableSectionElement>>('corpoTabela');
  private observadorDoCorpo?: MutationObserver;
  filtrosExpandidos = signal(false);
  filtrosCabemNumaLinha = signal(false);
  buscaEmFoco = signal(false);

  ngAfterViewInit() {
    const altura = this.filtrosWrapper()?.nativeElement.scrollHeight ?? 0;
    this.filtrosCabemNumaLinha.set(altura > 0 && altura <= ALTURA_MAX_UMA_LINHA_PX);
    this.observarTextosLongos();
  }

  ngOnDestroy() {
    this.observadorDoCorpo?.disconnect();
  }

  private observarTextosLongos() {
    const corpo = this.corpoTabela()?.nativeElement;
    if (!corpo) return;
    this.observadorDoCorpo = new MutationObserver(() => this.marcarTextosLongos(corpo));
    this.observadorDoCorpo.observe(corpo, { childList: true, characterData: true, subtree: true });
    this.marcarTextosLongos(corpo);
  }

  private marcarTextosLongos(corpo: HTMLElement) {
    corpo.querySelectorAll('.texto-longo').forEach(elemento => elemento.classList.remove('texto-longo'));
    const textos = document.createTreeWalker(corpo, NodeFilter.SHOW_TEXT);
    for (let texto = textos.nextNode(); texto; texto = textos.nextNode()) {
      if (TRECHO_LONGO_SEM_ESPACO.test(texto.textContent ?? '')) texto.parentElement?.classList.add('texto-longo');
    }
  }

  chaveDoItem(indice: number, item: T): unknown {
    return this.identificarPor()?.(item) ?? indice;
  }

  alternarFiltros() {
    this.filtrosExpandidos.update(v => !v);
  }

  aoFocarNoFiltro(evento: FocusEvent) {
    const alvo = evento.target as HTMLElement | null;
    this.buscaEmFoco.set(!!alvo?.closest('app-select-busca'));
  }

  aoSairDoFiltro() {
    this.buscaEmFoco.set(false);
  }

  classeConteudoFiltros(): string {
    const aberto = this.filtrosExpandidos() || this.buscaEmFoco();
    const desktopExpandido = this.filtrosCabemNumaLinha() || aberto;
    return [
      'transition-all duration-200 p-1 -m-1',
      aberto ? 'max-h-none opacity-100 overflow-visible' : 'max-h-0 opacity-0 overflow-hidden',
      desktopExpandido
        ? 'md:max-h-none md:opacity-100 md:overflow-visible'
        : 'md:max-h-[84px] md:opacity-100 md:overflow-hidden'
    ].join(' ');
  }

  classeBotaoFiltros(): string {
    return this.filtrosCabemNumaLinha() ? 'flex justify-end mb-2 md:hidden' : 'flex justify-end mb-2';
  }

  paginaAnterior() {
    if (this.paginaAtual() > 1) this.paginaMudou.emit(this.paginaAtual() - 1);
  }

  proximaPagina() {
    if (this.paginaAtual() < this.totalPaginas()) this.paginaMudou.emit(this.paginaAtual() + 1);
  }

  aoMudarTamanho(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.tamanhoPaginaMudou.emit(Number(select.value));
  }
}
