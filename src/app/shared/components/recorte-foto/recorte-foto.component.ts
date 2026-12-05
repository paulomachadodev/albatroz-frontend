import { AfterViewInit, Component, ElementRef, OnDestroy, inject, input, output, signal, viewChild } from '@angular/core';
import { ToastService } from '../../../core/feedback/toast.service';
import {
  LADO_DE_SAIDA, LADO_MINIMO_DA_FOTO, Recorte, ajustarRecorte, areaDeRecorte, arrastarRecorte,
  fotoGrandeOSuficiente, recorteInicial, zoomMaximo
} from '../../utils/recorte-foto.util';
import { ModalComponent } from '../modal/modal.component';

const PASSO_DA_ROLAGEM = 1.08;
const QUALIDADE_JPEG = 0.9;

interface Ponto {
  x: number;
  y: number;
}

@Component({
  selector: 'app-recorte-foto',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './recorte-foto.component.html'
})
export class RecorteFotoComponent implements AfterViewInit, OnDestroy {
  arquivo = input.required<File>();

  recortada = output<File>();
  cancelado = output<void>();

  readonly ladoDeSaida = LADO_DE_SAIDA;
  readonly tela = viewChild.required<ElementRef<HTMLCanvasElement>>('tela');
  readonly pronta = signal(false);
  readonly gerando = signal(false);
  readonly zoom = signal(1);
  readonly limiteDeZoom = signal(1);

  private readonly toast = inject(ToastService);
  private readonly ponteiros = new Map<number, Ponto>();
  private imagem: ImageBitmap | null = null;
  private recorte: Recorte = { zoom: 1, centroX: 0, centroY: 0 };
  private destruido = false;

  ngAfterViewInit(): void {
    createImageBitmap(this.arquivo(), { imageOrientation: 'from-image' }).then(
      imagem => this.aoCarregar(imagem),
      () => this.recusar('Não foi possível abrir essa imagem. Escolha outro arquivo.')
    );
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.imagem?.close();
  }

  definirZoom(zoom: number): void {
    this.aplicar({ ...this.recorte, zoom });
  }

  aoRolar(evento: WheelEvent): void {
    evento.preventDefault();
    this.definirZoom(this.recorte.zoom * (evento.deltaY < 0 ? PASSO_DA_ROLAGEM : 1 / PASSO_DA_ROLAGEM));
  }

  aoPressionar(evento: PointerEvent): void {
    const area = evento.currentTarget as HTMLElement;
    if (evento.isTrusted) area.setPointerCapture(evento.pointerId);
    this.ponteiros.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });
  }

  aoMover(evento: PointerEvent): void {
    const anterior = this.ponteiros.get(evento.pointerId);
    if (!anterior || !this.imagem) return;
    const distanciaAntes = this.distanciaEntrePonteiros();
    this.ponteiros.set(evento.pointerId, { x: evento.clientX, y: evento.clientY });

    if (this.ponteiros.size > 1) {
      if (distanciaAntes > 0) this.definirZoom(this.recorte.zoom * this.distanciaEntrePonteiros() / distanciaAntes);
      return;
    }

    this.aplicar(arrastarRecorte(this.tamanho(), this.recorte, evento.clientX - anterior.x, evento.clientY - anterior.y,
      this.tela().nativeElement.clientWidth || LADO_DE_SAIDA));
  }

  aoSoltar(evento: PointerEvent): void {
    this.ponteiros.delete(evento.pointerId);
  }

  usar(): void {
    if (!this.pronta() || this.gerando()) return;
    this.gerando.set(true);
    this.tela().nativeElement.toBlob(blob => {
      this.gerando.set(false);
      if (!blob) {
        this.recusar('Não foi possível recortar essa imagem. Escolha outro arquivo.');
        return;
      }
      this.recortada.emit(new File([blob], 'foto.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', QUALIDADE_JPEG);
  }

  private aoCarregar(imagem: ImageBitmap): void {
    if (this.destruido) {
      imagem.close();
      return;
    }
    const tamanho = { largura: imagem.width, altura: imagem.height };
    if (!fotoGrandeOSuficiente(tamanho)) {
      imagem.close();
      this.recusar(`A foto é pequena demais. Use uma imagem com pelo menos ${LADO_MINIMO_DA_FOTO} x ${LADO_MINIMO_DA_FOTO} pixels.`);
      return;
    }
    this.imagem = imagem;
    this.limiteDeZoom.set(zoomMaximo(tamanho));
    this.aplicar(recorteInicial(tamanho));
    this.pronta.set(true);
  }

  private recusar(mensagem: string): void {
    if (this.destruido) return;
    this.toast.erro(mensagem);
    this.cancelado.emit();
  }

  private aplicar(recorte: Recorte): void {
    if (!this.imagem) return;
    this.recorte = ajustarRecorte(this.tamanho(), recorte);
    this.zoom.set(this.recorte.zoom);
    this.desenhar();
  }

  private desenhar(): void {
    const contexto = this.tela().nativeElement.getContext('2d');
    if (!contexto || !this.imagem) return;
    const area = areaDeRecorte(this.tamanho(), this.recorte);
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, LADO_DE_SAIDA, LADO_DE_SAIDA);
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(this.imagem, area.x, area.y, area.lado, area.lado, 0, 0, LADO_DE_SAIDA, LADO_DE_SAIDA);
  }

  private tamanho() {
    return { largura: this.imagem!.width, altura: this.imagem!.height };
  }

  private distanciaEntrePonteiros(): number {
    const [primeiro, segundo] = Array.from(this.ponteiros.values());
    return segundo ? Math.hypot(primeiro.x - segundo.x, primeiro.y - segundo.y) : 0;
  }
}
