import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, firstValueFrom } from 'rxjs';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { ProdutosService } from '../../services/produtos.service';
import { ehArquivoDeImagem } from '../../utils/arquivo-de-imagem';

export interface ImagensDoProdutoAlteradas {
  idProduto: number;
  urlImagemPrincipal?: string;
  quantidadeImagens: number;
}

interface Envio {
  descricao: string;
  executar: () => Observable<unknown>;
}

const MAXIMO_IMAGENS = 8;
const TAMANHO_MAXIMO_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-thumb-imagem-produto',
  standalone: true,
  imports: [FormsModule, ModalComponent],
  templateUrl: './thumb-imagem-produto.component.html',
  host: { class: 'inline-block' }
})
export class ThumbImagemProdutoComponent {
  private readonly produtosService = inject(ProdutosService);
  private readonly toast = inject(ToastService);

  idProduto = input.required<number>();
  nome = input.required<string>();
  url = input<string | undefined>(undefined);
  quantidade = input(0);
  alterado = output<ImagensDoProdutoAlteradas>();

  readonly maximo = MAXIMO_IMAGENS;
  arrastando = signal(false);
  enviando = signal(false);
  concluidas = signal(0);
  total = signal(0);
  modalLinkAberto = signal(false);
  link = '';

  dica = computed(() =>
    `${this.quantidade()} de ${MAXIMO_IMAGENS} imagens. Clique para abrir, arraste para enviar ou use o botão direito para colar um link.`);

  aoArrastarSobre(evento: DragEvent) {
    evento.preventDefault();
    evento.stopPropagation();
    if (!this.enviando()) this.arrastando.set(true);
  }

  aoSair() {
    this.arrastando.set(false);
  }

  aoSoltar(evento: DragEvent) {
    evento.preventDefault();
    evento.stopPropagation();
    this.arrastando.set(false);
    if (this.enviando()) return;

    const arquivos = Array.from(evento.dataTransfer?.files ?? []);
    if (arquivos.length > 0) {
      this.enviarArquivos(arquivos);
      return;
    }

    const link = this.linkArrastado(evento.dataTransfer);
    if (link) this.enviar([this.envioPorLink(link)]);
    else this.toast.erro('Solte arquivos de imagem ou um link de imagem.');
  }

  abrirColarLink(evento: Event) {
    evento.preventDefault();
    evento.stopPropagation();
    if (this.enviando()) return;
    if (this.quantidade() >= MAXIMO_IMAGENS) {
      this.avisarLimite();
      return;
    }
    this.link = '';
    this.modalLinkAberto.set(true);
  }

  fecharColarLink() {
    this.modalLinkAberto.set(false);
  }

  enviarLink() {
    const link = this.link.trim();
    if (!link) return;
    this.fecharColarLink();
    this.enviar([this.envioPorLink(link)]);
  }

  private linkArrastado(dados: DataTransfer | null): string | null {
    const texto = dados?.getData('text/uri-list') || dados?.getData('text/plain') || '';
    const linha = texto.split('\n').map(l => l.trim()).find(l => /^https?:/i.test(l));
    return linha ?? null;
  }

  private enviarArquivos(arquivos: File[]) {
    const imagens = arquivos.filter(ehArquivoDeImagem);
    if (imagens.length === 0) {
      this.toast.erro('Selecione apenas arquivos de imagem.');
      return;
    }
    if (imagens.length < arquivos.length) {
      this.toast.erro(`${arquivos.length - imagens.length} arquivo(s) ignorado(s) por não serem imagem.`);
    }

    const grandes = imagens.filter(a => a.size > TAMANHO_MAXIMO_BYTES);
    grandes.forEach(a => this.toast.erro(`"${a.name}" passa de 20 MB e não foi enviada.`));

    this.enviar(imagens
      .filter(a => a.size <= TAMANHO_MAXIMO_BYTES)
      .map(arquivo => ({
        descricao: arquivo.name,
        executar: () => this.produtosService.uploadImagem(this.idProduto(), arquivo)
      })));
  }

  private envioPorLink(link: string): Envio {
    return { descricao: 'link', executar: () => this.produtosService.uploadImagemPorUrl(this.idProduto(), link) };
  }

  private avisarLimite() {
    this.toast.erro(`Produto já atingiu o máximo de ${MAXIMO_IMAGENS} imagens.`);
  }

  private async enviar(envios: Envio[]) {
    if (envios.length === 0) return;

    const vagas = Math.max(MAXIMO_IMAGENS - this.quantidade(), 0);
    if (vagas === 0) {
      this.avisarLimite();
      return;
    }
    if (envios.length > vagas) {
      this.toast.erro(`${envios.length - vagas} imagem(ns) não coube(ram). Máximo de ${MAXIMO_IMAGENS} por produto.`);
    }

    const aEnviar = envios.slice(0, vagas);
    const idProduto = this.idProduto();
    this.total.set(aEnviar.length);
    this.concluidas.set(0);
    this.enviando.set(true);

    let enviadas = 0;
    for (const envio of aEnviar) {
      try {
        await firstValueFrom(envio.executar());
        enviadas++;
      } catch (erro) {
        this.toast.erroServidor(erro, `Não foi possível enviar a imagem (${envio.descricao}).`);
      }
      this.concluidas.update(valor => valor + 1);
    }

    if (enviadas > 0) {
      this.toast.sucesso(enviadas > 1 ? `${enviadas} imagens enviadas.` : 'Imagem enviada.');
      await this.publicarAlteracao(idProduto);
    }
    this.enviando.set(false);
  }

  private async publicarAlteracao(idProduto: number) {
    try {
      const resposta = await firstValueFrom(this.produtosService.obter(idProduto));
      const imagens = resposta.dados?.imagens ?? [];
      this.alterado.emit({ idProduto, urlImagemPrincipal: imagens[0]?.url, quantidadeImagens: imagens.length });
    } catch (erro) {
      this.toast.erroServidor(erro, 'Imagens enviadas. Atualize a página para ver a miniatura.');
    }
  }
}
