import { TestBed } from '@angular/core/testing';
import { ThumbImagemProdutoComponent } from './thumb-imagem-produto.component';
import { EnvioImagensProdutoService } from '../../services/envio-imagens-produto.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import { AuthService } from '../../../../core/auth/auth.service';

describe('ThumbImagemProdutoComponent permissao de envio', () => {
  let envio: jasmine.SpyObj<EnvioImagensProdutoService>;

  function criar(permissoes: string[]) {
    envio = jasmine.createSpyObj<EnvioImagensProdutoService>('EnvioImagensProdutoService', ['enviar', 'progresso', 'envioDeArquivo', 'envioDeLink']);
    envio.progresso.and.returnValue(null);
    TestBed.configureTestingModule({
      providers: [
        { provide: EnvioImagensProdutoService, useValue: envio },
        { provide: ToastService, useValue: { erro: () => undefined } },
        { provide: AuthService, useValue: { temPermissao: (chave: string) => permissoes.includes(chave) } }
      ]
    });
    const fixture = TestBed.createComponent(ThumbImagemProdutoComponent);
    fixture.componentRef.setInput('idProduto', 10);
    fixture.componentRef.setInput('nome', 'Caderno');
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  function soltarArquivo(): DragEvent {
    const dados = new DataTransfer();
    dados.items.add(new File(['x'], 'foto.png', { type: 'image/png' }));
    return new DragEvent('drop', { dataTransfer: dados, cancelable: true });
  }

  it('envia o arquivo solto por quem edita a aba web', () => {
    const componente = criar(['produtos_web:editar']);
    componente.aoSoltar(soltarArquivo());
    expect(envio.enviar).toHaveBeenCalledTimes(1);
  });

  it('ignora arrastar, soltar e colar link sem permissao, sem deixar o navegador abrir o arquivo', () => {
    const componente = criar(['produtos_web:ler']);
    const evento = soltarArquivo();
    componente.aoArrastarSobre(evento);
    componente.aoSoltar(evento);
    componente.abrirColarLink(new MouseEvent('contextmenu', { cancelable: true }));
    expect(evento.defaultPrevented).toBeTrue();
    expect(componente.arrastando()).toBeFalse();
    expect(componente.produtoDoLink()).toBeNull();
    expect(envio.enviar).not.toHaveBeenCalled();
    expect(componente.dica()).not.toContain('arraste');
  });
});
