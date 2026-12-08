import { Component, OnDestroy, computed, signal } from '@angular/core';

import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { timeout } from 'rxjs';
import { ProdutosService } from '../../services/produtos.service';
import { ProdutoImportarImagensCorrespondido, ProdutoImportarImagensResposta } from '../../dtos/produto-resposta.dto';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { OverlayProgressoComponent } from '../../../../shared/components/overlay-progresso/overlay-progresso.component';
import { ToggleComponent } from '../../../../shared/components/toggle/toggle.component';
import { DrawerComponent } from '../../../../shared/components/drawer/drawer.component';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../shared/components/btn-icone/btn-icone.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { MiniaturasLocais } from './miniaturas-locais';
import { dividirEmLotes } from './lotes-envio';

interface FotoDoLote {
  nomeArquivo: string;
  produto: string;
}

interface ResumoImportacao {
  sucesso: number;
  ignoradas: ProdutoImportarImagensCorrespondido[];
  semCorrespondencia: string[];
  naoConfirmadas: FotoDoLote[];
}

interface FalhaDeLote {
  loteComFalha: File[];
  naoEnviados: File[];
  parcial: ProdutoImportarImagensResposta;
}

@Component({
  selector: 'app-produtos-importar-imagens',
  standalone: true,
  imports: [BtnIconeComponent, PageHeaderComponent, ListagemPaginadaComponent, OverlayProgressoComponent, ToggleComponent, DrawerComponent, BreadcrumbComponent, ModalComponent, NgTemplateOutlet],
  templateUrl: './produtos-importar-imagens.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class ProdutosImportarImagensComponent implements OnDestroy {
  modo = signal<'codigo_produto' | 'codigo_fornecedor'>('codigo_fornecedor');
  pularSeJaTemImagem = signal(true);

  arquivos = signal<File[]>([]);
  arrastandoSobreZona = signal(false);
  processandoPreview = signal(false);
  confirmandoImportacao = signal(false);
  resultadoPreview = signal<ProdutoImportarImagensResposta | null>(null);

  resumoImportacao = signal<ResumoImportacao | null>(null);
  drawerIgnoradasAberto = signal(false);
  drawerSemCorrespondenciaAberto = signal(false);
  drawerNaoConfirmadasAberto = signal(false);

  readonly miniaturas = new MiniaturasLocais();
  fotoAmpliada = signal<FotoDoLote | null>(null);
  private fotosComFalha = new Set<string>();

  readonly identificarPorArquivo = (item: ProdutoImportarImagensCorrespondido) => item.nomeArquivo;

  paginaAtual = signal(1);
  tamanhoPagina = signal(10);

  correspondidosPagina = computed(() => {
    const todos = this.resultadoPreview()?.correspondidos ?? [];
    const inicio = (this.paginaAtual() - 1) * this.tamanhoPagina();
    return todos.slice(inicio, inicio + this.tamanhoPagina());
  });

  totalPaginas = computed(() => {
    const total = this.resultadoPreview()?.correspondidos.length ?? 0;
    return Math.max(1, Math.ceil(total / this.tamanhoPagina()));
  });

  constructor(
    private produtosService: ProdutosService,
    private toast: ToastService,
    private confirm: ConfirmService,
    private router: Router
  ) {}

  ngOnDestroy() {
    this.miniaturas.liberar();
  }

  enderecoMiniatura(nomeArquivo: string): string | null {
    return this.fotosComFalha.has(nomeArquivo) ? null : this.miniaturas.endereco(nomeArquivo);
  }

  aoFalharMiniatura(nomeArquivo: string) {
    this.fotosComFalha.add(nomeArquivo);
  }

  ampliarFoto(nomeArquivo: string, produto = '') {
    this.fotoAmpliada.set({ nomeArquivo, produto });
  }

  voltar() {
    this.router.navigate(['/produtos']);
  }

  aoMudarModo(modo: 'codigo_produto' | 'codigo_fornecedor') {
    this.modo.set(modo);
    if (this.arquivos().length > 0) this.gerarPreview();
  }

  aoMudarPularSeJaTemImagem(valor: boolean) {
    this.pularSeJaTemImagem.set(valor);
    if (this.arquivos().length > 0) this.gerarPreview();
  }

  qtdJaTinhaImagem = computed(() =>
    new Set((this.resultadoPreview()?.correspondidos ?? [])
      .filter(i => i.produtoJaTinhaImagem)
      .map(i => i.idProduto)).size);

  aoSelecionarArquivos(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    this.definirArquivos(Array.from(input.files));
    input.value = '';
  }

  aoArrastarSobre(event: DragEvent) {
    event.preventDefault();
    this.arrastandoSobreZona.set(true);
  }

  aoSairDaZona() {
    this.arrastandoSobreZona.set(false);
  }

  aoSoltar(event: DragEvent) {
    event.preventDefault();
    this.arrastandoSobreZona.set(false);

    const itens = event.dataTransfer?.items;
    if (itens && itens.length > 0 && typeof itens[0]?.webkitGetAsEntry === 'function') {
      this.extrairArquivosDeItens(itens)
        .then(arquivos => {
          if (arquivos.length > 0) this.definirArquivos(arquivos);
        })
        .catch(() => this.toast.erro('Não foi possível ler os arquivos da pasta arrastada.'));
      return;
    }

    const arquivos = event.dataTransfer?.files;
    if (!arquivos || arquivos.length === 0) return;
    this.definirArquivos(Array.from(arquivos));
  }

  private async extrairArquivosDeItens(itens: DataTransferItemList): Promise<File[]> {
    const entradas = Array.from(itens)
      .map(item => item.webkitGetAsEntry())
      .filter((entrada): entrada is FileSystemEntry => entrada !== null);

    const acumulador: File[] = [];
    await Promise.all(entradas.map(entrada => this.percorrerEntrada(entrada, acumulador)));
    return acumulador;
  }

  private async percorrerEntrada(entrada: FileSystemEntry, acumulador: File[]): Promise<void> {
    if (entrada.isFile) {
      const arquivo = await new Promise<File>((resolve, reject) =>
        (entrada as FileSystemFileEntry).file(resolve, reject));
      acumulador.push(arquivo);
      return;
    }

    if (entrada.isDirectory) {
      const leitor = (entrada as FileSystemDirectoryEntry).createReader();
      let pagina: FileSystemEntry[];
      do {
        pagina = await new Promise<FileSystemEntry[]>((resolve, reject) => leitor.readEntries(resolve, reject));
        await Promise.all(pagina.map(sub => this.percorrerEntrada(sub, acumulador)));
      } while (pagina.length > 0);
    }
  }

  private removerNomesDuplicados(arquivos: File[]): File[] {
    const vistos = new Set<string>();
    const unicos: File[] = [];
    const duplicados: string[] = [];

    for (const arquivo of arquivos) {
      if (vistos.has(arquivo.name)) {
        duplicados.push(arquivo.name);
        continue;
      }
      vistos.add(arquivo.name);
      unicos.push(arquivo);
    }

    if (duplicados.length > 0) {
      const amostra = [...new Set(duplicados)].slice(0, 3).join(', ');
      this.toast.erro(`${duplicados.length} arquivo(s) com nome repetido em subpastas diferentes foram ignorados (ex: ${amostra}) — renomeie antes de importar.`);
    }

    return unicos;
  }

  private static readonly EXTENSOES_IMAGEM = ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif', 'tif', 'tiff', 'heic'];

  private ehArquivoDeImagem(arquivo: File): boolean {
    if (arquivo.type.startsWith('image/')) return true;
    const extensao = arquivo.name.split('.').pop()?.toLowerCase();
    return !!extensao && ProdutosImportarImagensComponent.EXTENSOES_IMAGEM.includes(extensao);
  }

  private definirArquivos(arquivos: File[]) {
    const imagens = arquivos.filter(a => this.ehArquivoDeImagem(a));
    if (imagens.length === 0) {
      this.toast.erro('Selecione apenas arquivos de imagem.');
      return;
    }

    const semDuplicata = this.removerNomesDuplicados(imagens);
    this.miniaturas.definir(semDuplicata);
    this.fotosComFalha.clear();
    this.fotoAmpliada.set(null);
    this.arquivos.set(semDuplicata);
    this.resultadoPreview.set(null);
    this.resumoImportacao.set(null);
    this.paginaAtual.set(1);
    this.gerarPreview();
  }

  limpar() {
    this.miniaturas.manterSomente(this.nomesNoResumo(this.resumoImportacao()));
    this.limparSelecao();
  }

  private limparSelecao() {
    this.fotoAmpliada.set(null);
    this.arquivos.set([]);
    this.resultadoPreview.set(null);
    this.paginaAtual.set(1);
  }

  async excluirDoLote(item: ProdutoImportarImagensCorrespondido) {
    const confirmado = await this.confirm.confirmar(
      `Excluir "${item.nomeArquivo}" do lote?`,
      'Esse arquivo não será enviado nessa importação.',
      { textoConfirmar: 'Excluir' }
    );
    if (!confirmado) return;

    this.miniaturas.remover(item.nomeArquivo);
    this.arquivos.set(this.arquivos().filter(a => a.name !== item.nomeArquivo));
    if (this.arquivos().length === 0) {
      this.limpar();
      return;
    }

    const atual = this.resultadoPreview();
    if (atual) {
      this.resultadoPreview.set({
        ...atual,
        correspondidos: atual.correspondidos.filter(c => c.nomeArquivo !== item.nomeArquivo)
      });
    }
  }

  abrirDrawerIgnoradas() {
    if ((this.resumoImportacao()?.ignoradas.length ?? 0) === 0) return;
    this.drawerIgnoradasAberto.set(true);
  }

  abrirDrawerSemCorrespondencia() {
    if ((this.resumoImportacao()?.semCorrespondencia.length ?? 0) === 0) return;
    this.drawerSemCorrespondenciaAberto.set(true);
  }

  abrirDrawerNaoConfirmadas() {
    if ((this.resumoImportacao()?.naoConfirmadas.length ?? 0) === 0) return;
    this.drawerNaoConfirmadasAberto.set(true);
  }

  aoMudarPagina(pagina: number) {
    this.paginaAtual.set(pagina);
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.paginaAtual.set(1);
  }

  private static readonly TIMEOUT_PREVIA_MS = 90_000;
  private static readonly TIMEOUT_CONFIRMACAO_MS = 180_000;
  private static readonly MAXIMO_TENTATIVAS_PREVIA = 3;

  private processandoLote = signal<{ atual: number; total: number } | null>(null);
  readonly progressoLotes = this.processandoLote.asReadonly();

  private execucaoLoteAtual = 0;

  private executarEmLotes(confirmar: boolean, aoConcluir: (res: ProdutoImportarImagensResposta) => void, aoErro: (err: unknown, falha: FalhaDeLote) => void) {
    const idExecucao = ++this.execucaoLoteAtual;
    const produtoPorArquivo = new Map((this.resultadoPreview()?.correspondidos ?? []).map(i => [i.nomeArquivo, i.idProduto]));
    const lotes = dividirEmLotes(this.arquivos(), produtoPorArquivo);
    const limiteDeEspera = confirmar ? ProdutosImportarImagensComponent.TIMEOUT_CONFIRMACAO_MS : ProdutosImportarImagensComponent.TIMEOUT_PREVIA_MS;
    const acumulado: ProdutoImportarImagensResposta = { confirmado: confirmar, correspondidos: [], semCorrespondencia: [] };

    const proximo = (indice: number, tentativa = 1) => {
      if (idExecucao !== this.execucaoLoteAtual) return;

      if (indice >= lotes.length) {
        this.processandoLote.set(null);
        aoConcluir(acumulado);
        return;
      }

      this.processandoLote.set({ atual: indice + 1, total: lotes.length });
      this.produtosService.importarImagensLote(lotes[indice], confirmar, this.modo(), this.pularSeJaTemImagem())
        .pipe(timeout(limiteDeEspera))
        .subscribe({
          next: res => {
            if (idExecucao !== this.execucaoLoteAtual) return;
            try {
              if (res.dados) {
                acumulado.correspondidos.push(...res.dados.correspondidos);
                acumulado.semCorrespondencia.push(...res.dados.semCorrespondencia);
              }
              proximo(indice + 1);
            } catch (ex) {
              this.processandoLote.set(null);
              aoErro(ex, { loteComFalha: [], naoEnviados: [], parcial: acumulado });
            }
          },
          error: err => {
            if (idExecucao !== this.execucaoLoteAtual) return;
            const podeTentarDeNovo = !confirmar && (err?.status === 0 || err?.name === 'TimeoutError')
              && tentativa < ProdutosImportarImagensComponent.MAXIMO_TENTATIVAS_PREVIA;
            if (podeTentarDeNovo) {
              proximo(indice, tentativa + 1);
              return;
            }
            this.processandoLote.set(null);
            aoErro(err, { loteComFalha: lotes[indice], naoEnviados: lotes.slice(indice + 1).flat(), parcial: acumulado });
          }
        });
    };

    proximo(0);
  }

  private gerarPreview() {
    if (this.arquivos().length === 0) return;

    this.processandoPreview.set(true);
    this.executarEmLotes(
      false,
      res => { this.resultadoPreview.set(res); this.processandoPreview.set(false); },
      err => { this.processandoPreview.set(false); this.toast.erroServidor(err, 'Não foi possível processar os arquivos.'); }
    );
  }

  confirmarImportacao() {
    if (this.arquivos().length === 0) return;

    this.confirmandoImportacao.set(true);
    this.executarEmLotes(
      true,
      res => {
        this.registrarImportacao(res, [], []);
        this.toast.sucesso('Importado com sucesso!');
      },
      (err, falha) => this.tratarFalhaNaConfirmacao(err, falha)
    );
  }

  private tratarFalhaNaConfirmacao(err: unknown, { loteComFalha, naoEnviados, parcial }: FalhaDeLote) {
    const recusadoSemGravar = err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500;
    if (!recusadoSemGravar) {
      this.registrarImportacao(parcial, this.identificarFotos(loteComFalha), naoEnviados);
      this.toast.aviso('Importação interrompida', 'Confira as fotos no cadastro antes de reenviar.');
      return;
    }

    this.confirmandoImportacao.set(false);
    if (parcial.correspondidos.length + parcial.semCorrespondencia.length > 0) {
      this.registrarImportacao(parcial, [], [...loteComFalha, ...naoEnviados]);
    }
    this.toast.erroServidor(err, 'Não foi possível confirmar a importação.');
  }

  private identificarFotos(arquivos: File[]): FotoDoLote[] {
    const correspondidos = new Map((this.resultadoPreview()?.correspondidos ?? []).map(i => [i.nomeArquivo, i]));
    return arquivos.map(({ name }) => {
      const item = correspondidos.get(name);
      return { nomeArquivo: name, produto: item ? `${item.codigoProduto} · ${item.nomeProduto}` : '' };
    });
  }

  private registrarImportacao(res: ProdutoImportarImagensResposta, naoConfirmadas: FotoDoLote[], pendentes: File[]) {
    this.confirmandoImportacao.set(false);

    const anterior = this.resumoImportacao();
    const resumo: ResumoImportacao = {
      sucesso: (anterior?.sucesso ?? 0) + res.correspondidos.filter(i => !i.erro).length,
      ignoradas: [...(anterior?.ignoradas ?? []), ...res.correspondidos.filter(i => !!i.erro)],
      semCorrespondencia: [...(anterior?.semCorrespondencia ?? []), ...res.semCorrespondencia],
      naoConfirmadas: [...(anterior?.naoConfirmadas ?? []), ...naoConfirmadas]
    };
    const nomesPendentes = new Set(pendentes.map(a => a.name));

    this.resumoImportacao.set(resumo);
    this.miniaturas.manterSomente([...this.nomesNoResumo(resumo), ...nomesPendentes]);

    if (pendentes.length === 0) {
      this.limparSelecao();
      return;
    }

    this.arquivos.set(pendentes);
    this.paginaAtual.set(1);
    this.resultadoPreview.update(previa => previa && {
      ...previa,
      correspondidos: previa.correspondidos.filter(i => nomesPendentes.has(i.nomeArquivo)),
      semCorrespondencia: previa.semCorrespondencia.filter(nome => nomesPendentes.has(nome))
    });
  }

  private nomesNoResumo(resumo: ResumoImportacao | null): string[] {
    if (!resumo) return [];
    return [
      ...resumo.ignoradas.map(i => i.nomeArquivo),
      ...resumo.semCorrespondencia,
      ...resumo.naoConfirmadas.map(i => i.nomeArquivo)
    ];
  }
}
