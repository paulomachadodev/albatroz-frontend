import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from '../../../core/feedback/toast.service';
import { RecorteFotoComponent } from './recorte-foto.component';

function arquivoDeImagem(largura: number, altura: number): Promise<File> {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  tela.getContext('2d')!.fillRect(0, 0, largura, altura);
  return new Promise(resolver => tela.toBlob(blob => resolver(new File([blob!], 'origem.png', { type: 'image/png' })), 'image/png'));
}

describe('RecorteFotoComponent', () => {
  let toast: jasmine.SpyObj<ToastService>;

  function abrir(arquivo: File) {
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['erro']);
    TestBed.configureTestingModule({ imports: [RecorteFotoComponent], providers: [{ provide: ToastService, useValue: toast }] });
    const fixture = TestBed.createComponent(RecorteFotoComponent);
    fixture.componentRef.setInput('arquivo', arquivo);
    const cancelado = jasmine.createSpy('cancelado');
    fixture.componentInstance.cancelado.subscribe(cancelado);
    fixture.detectChanges();
    return { fixture, cancelado };
  }

  async function aguardar(fixture: ComponentFixture<RecorteFotoComponent>, condicao: () => boolean) {
    for (let tentativa = 0; tentativa < 100 && !condicao(); tentativa++) {
      await new Promise(resolver => setTimeout(resolver, 20));
    }
    fixture.detectChanges();
  }

  it('entrega somente um quadrado jpeg de 512 pixels', async () => {
    const { fixture } = abrir(await arquivoDeImagem(900, 600));
    await aguardar(fixture, () => fixture.componentInstance.pronta());

    const arquivo = await new Promise<File>(resolver => {
      fixture.componentInstance.recortada.subscribe(resolver);
      fixture.componentInstance.usar();
    });
    const imagem = await createImageBitmap(arquivo);

    expect(arquivo.type).toBe('image/jpeg');
    expect([imagem.width, imagem.height]).toEqual([512, 512]);
  });

  it('limita o zoom no controle, na rolagem e na pinca', async () => {
    const { fixture } = abrir(await arquivoDeImagem(900, 600));
    await aguardar(fixture, () => fixture.componentInstance.pronta());
    const componente = fixture.componentInstance;

    componente.definirZoom(99);
    expect(componente.zoom()).toBe(600 / 256);
    for (let passo = 0; passo < 40; passo++) componente.aoRolar(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
    expect(componente.zoom()).toBe(1);

    const area = (fixture.nativeElement as HTMLElement).querySelector('[data-area-de-recorte]')!;
    const ponteiro = (tipo: string, pointerId: number, clientX: number) =>
      area.dispatchEvent(new PointerEvent(tipo, { pointerId, clientX, clientY: 0 }));
    ponteiro('pointerdown', 1, 0);
    ponteiro('pointerdown', 2, 100);
    ponteiro('pointermove', 2, 150);
    expect(componente.zoom()).toBeCloseTo(1.5, 5);
    ponteiro('pointermove', 2, 5000);
    expect(componente.zoom()).toBe(600 / 256);
  });

  it('avisa e cancela quando a foto e pequena', async () => {
    const { fixture, cancelado } = abrir(await arquivoDeImagem(120, 600));
    await aguardar(fixture, () => cancelado.calls.any());

    expect(toast.erro).toHaveBeenCalledOnceWith('A foto é pequena demais. Use uma imagem com pelo menos 200 x 200 pixels.');
  });

  it('avisa e cancela quando o arquivo nao e uma imagem', async () => {
    const { fixture, cancelado } = abrir(new File(['nada'], 'quebrada.png', { type: 'image/png' }));
    await aguardar(fixture, () => cancelado.calls.any());

    expect(toast.erro).toHaveBeenCalledOnceWith('Não foi possível abrir essa imagem. Escolha outro arquivo.');
  });
});
