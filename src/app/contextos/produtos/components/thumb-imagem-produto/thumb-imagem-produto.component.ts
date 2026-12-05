import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { EnvioDeImagem, EnvioImagensProdutoService } from '../../services/envio-imagens-produto.service';
import { ehArquivoDeImagem } from '../../utils/arquivo-de-imagem';

interface ProdutoDoLink {
  id: number;
  nome: string;
  quantidade: number;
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
  private readonly envioImagens = inject(EnvioImagensProdutoService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  idProduto = input.required<number>();
  nome = input.required<string>();
  url = input<string | undefined>(undefined);
  quantidade = input(0);

  readonly maximo = MAXIMO_IMAGENS;
  arrastando = signal(false);
  progresso = computed(() => this.envioImagens.progresso(this.idProduto()));
  enviando = computed(() => this.progresso() !== null);
  produtoDoLink = signal<ProdutoDoLink | null>(null);
  link = '';

  podeEnviar = computed(() => this.auth.temPermissao('produtos_web:editar'));
  dica = computed(() => this.podeEnviar()
    ? `${this.quantidade()} de ${MAXIMO_IMAGENS} imagens. Clique para abrir, arraste para enviar ou use o botão direito para colar um link.`
    : `${this.quantidade()} de ${MAXIMO_IMAGENS} imagens. Clique para abrir.`);

  aoArrastarSobre(evento: DragEvent) {
    evento.preventDefault();
    evento.stopPropagation();
    if (this.podeEnviar() && !this.enviando()) this.arrastando.set(true);
  }

  aoSair() {
    this.arrastando.set(false);
  }

  aoSoltar(evento: DragEvent) {
    evento.preventDefault();
    evento.stopPropagation();
    this.arrastando.set(false);
    if (!this.podeEnviar() || this.enviando()) return;

    const arquivos = Array.from(evento.dataTransfer?.files ?? []);
    if (arquivos.length > 0) {
      this.enviarArquivos(arquivos);
      return;
    }

    const link = this.linkArrastado(evento.dataTransfer);
    if (link) this.enviar(this.idProduto(), this.quantidade(), [this.envioImagens.envioDeLink(this.idProduto(), link)]);
    else this.toast.erro('Solte arquivos de imagem ou um link de imagem.');
  }

  abrirColarLink(evento: Event) {
    if (!this.podeEnviar()) return;
    evento.preventDefault();
    evento.stopPropagation();
    if (this.enviando()) return;
    if (this.quantidade() >= MAXIMO_IMAGENS) {
      this.avisarLimite();
      return;
    }
    this.link = '';
    this.produtoDoLink.set({ id: this.idProduto(), nome: this.nome(), quantidade: this.quantidade() });
  }

  fecharColarLink() {
    this.produtoDoLink.set(null);
  }

  enviarLink() {
    const link = this.link.trim();
    const produto = this.produtoDoLink();
    if (!link || !produto) return;
    this.fecharColarLink();
    this.enviar(produto.id, produto.quantidade, [this.envioImagens.envioDeLink(produto.id, link)]);
  }

  private linkArrastado(dados: DataTransfer | null): string | null {
    const texto = dados?.getData('text/uri-list') || dados?.getData('text/plain') || '';
    const linha = texto.split('\n').map(l => l.trim()).find(l => /^https?:/i.test(l));
    return linha ?? null;
  }

  private enviarArquivos(arquivos: File[]) {
    const idProduto = this.idProduto();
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

    this.enviar(idProduto, this.quantidade(), imagens
      .filter(a => a.size <= TAMANHO_MAXIMO_BYTES)
      .map(arquivo => this.envioImagens.envioDeArquivo(idProduto, arquivo)));
  }

  private avisarLimite() {
    this.toast.erro(`Produto já atingiu o máximo de ${MAXIMO_IMAGENS} imagens.`);
  }

  private enviar(idProduto: number, quantidadeAtual: number, envios: EnvioDeImagem[]) {
    if (envios.length === 0) return;

    const vagas = Math.max(MAXIMO_IMAGENS - quantidadeAtual, 0);
    if (vagas === 0) {
      this.avisarLimite();
      return;
    }
    if (envios.length > vagas) {
      this.toast.erro(`${envios.length - vagas} imagem(ns) não coube(ram). Máximo de ${MAXIMO_IMAGENS} por produto.`);
    }

    this.envioImagens.enviar(idProduto, envios.slice(0, vagas));
  }
}
