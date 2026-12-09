import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { NEVER, Subject, of, throwError } from 'rxjs';
import { ProdutosImportarImagensComponent } from './produtos-importar-imagens.component';
import { ProdutosService } from '../../services/produtos.service';
import { Resultado } from '../../../../core/models/resultado.model';
import { ToastService } from '../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../core/feedback/confirm.service';
import { ProdutoImportarImagensCorrespondido, ProdutoImportarImagensResposta } from '../../dtos/produto-resposta.dto';

describe('ProdutosImportarImagensComponent miniaturas', () => {
  let fixture: ComponentFixture<ProdutosImportarImagensComponent>;
  let componente: ProdutosImportarImagensComponent;
  let produtos: jasmine.SpyObj<ProdutosService>;
  let criar: jasmine.Spy;
  let revogar: jasmine.Spy;
  let criados: Map<string, string>;
  let semCorrespondencia: string[];
  let comErro: string[];
  let respostaPadrao: ProdutosService['importarImagensLote'];

  const pixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

  const arquivo = (nome: string) => new File(['x'], nome, { type: nome.endsWith('.tif') ? 'image/tiff' : 'image/jpeg' });

  const correspondido = (nome: string): ProdutoImportarImagensCorrespondido => ({
    nomeArquivo: nome, idProduto: Number(/\d+/.exec(nome)?.[0] ?? 0), codigoProduto: 'C1', nomeProduto: 'Caneta azul', indice: 1,
    erro: comErro.includes(nome) ? 'Produto já tem imagem' : undefined
  });

  const selecionar = (...nomes: string[]) => {
    componente.aoSelecionarArquivos({ target: { files: nomes.map(arquivo), value: '' } } as unknown as Event);
    fixture.detectChanges();
  };

  const elemento = () => fixture.nativeElement as HTMLElement;
  const botoesAmpliar = () => Array.from(elemento().querySelectorAll<HTMLButtonElement>('button[aria-label^="Ampliar foto"]'));
  const revogados = () => revogar.calls.allArgs().map(args => args[0]);

  beforeEach(() => {
    criados = new Map();
    semCorrespondencia = [];
    comErro = [];
    criar = spyOn(URL, 'createObjectURL').and.callFake(((origem: File) => {
      const endereco = `${pixel}#${origem.name}`;
      criados.set(origem.name, endereco);
      return endereco;
    }) as typeof URL.createObjectURL);
    revogar = spyOn(URL, 'revokeObjectURL');

    produtos = jasmine.createSpyObj<ProdutosService>('ProdutosService', ['importarImagensLote']);
    respostaPadrao = (arquivos, confirmar) => of({
      sucesso: true,
      dados: {
        confirmado: confirmar,
        correspondidos: arquivos.filter(a => !semCorrespondencia.includes(a.name)).map(a => correspondido(a.name)),
        semCorrespondencia: arquivos.filter(a => semCorrespondencia.includes(a.name)).map(a => a.name)
      }
    } as unknown as Resultado<ProdutoImportarImagensResposta>);
    produtos.importarImagensLote.and.callFake(respostaPadrao);

    TestBed.configureTestingModule({
      imports: [ProdutosImportarImagensComponent],
      providers: [
        provideRouter([]),
        { provide: ProdutosService, useValue: produtos },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['sucesso', 'erro', 'aviso', 'erroServidor']) },
        { provide: ConfirmService, useValue: { confirmar: () => Promise.resolve(true) } }
      ]
    });
    fixture = TestBed.createComponent(ProdutosImportarImagensComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mostra a miniatura de cada linha e cria endereço só para a página exibida', () => {
    selecionar(...Array.from({ length: 12 }, (_, i) => `${i}.jpg`));

    expect(botoesAmpliar().length).toBe(10);
    expect(criar).toHaveBeenCalledTimes(10);
    expect(botoesAmpliar()[0].querySelector('img')!.getAttribute('src')).toBe(criados.get('0.jpg')!);

    componente.aoMudarPagina(2);
    fixture.detectChanges();
    componente.aoMudarPagina(1);
    fixture.detectChanges();

    expect(criar).toHaveBeenCalledTimes(12);
  });

  it('abre a foto grande ao clicar na miniatura', () => {
    selecionar('a.jpg');

    botoesAmpliar()[0].click();
    fixture.detectChanges();

    const dialogo = elemento().querySelector('[role="dialog"]')!;
    expect(dialogo.querySelector('img')!.getAttribute('src')).toBe(criados.get('a.jpg')!);
    expect(dialogo.textContent).toContain('Caneta azul');
  });

  it('usa ícone para formato sem prévia e para imagem que falha ao carregar', () => {
    selecionar('a.tif', 'b.jpg');

    expect(criar).toHaveBeenCalledTimes(1);
    expect(botoesAmpliar().length).toBe(1);

    botoesAmpliar()[0].querySelector('img')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(botoesAmpliar().length).toBe(0);
    expect(elemento().querySelectorAll('tbody img').length).toBe(0);
    expect(elemento().querySelectorAll('[aria-label^="Pré-visualização indisponível"]').length).toBe(2);
  });

  it('revoga ao remover item, trocar a seleção, cancelar e destruir', async () => {
    selecionar('a.jpg', 'b.jpg');

    await componente.excluirDoLote(correspondido('a.jpg'));
    fixture.detectChanges();
    expect(revogados()).toEqual([criados.get('a.jpg')]);

    selecionar('c.jpg');
    expect(revogados()).toContain(criados.get('b.jpg'));

    componente.limpar();
    fixture.detectChanges();
    expect(revogados()).toContain(criados.get('c.jpg'));

    selecionar('d.jpg');
    fixture.destroy();
    expect(revogados()).toContain(criados.get('d.jpg'));
    expect(revogar).toHaveBeenCalledTimes(4);
  });

  it('depois de confirmar mantém só as fotos ignoradas e sem correspondência', () => {
    semCorrespondencia = ['semproduto.jpg'];
    comErro = ['ignorada.jpg'];
    selecionar('ok.jpg', 'ignorada.jpg', 'semproduto.jpg');

    componente.confirmarImportacao();
    fixture.detectChanges();

    expect(revogados()).toEqual([criados.get('ok.jpg')]);
    expect(criados.has('semproduto.jpg')).toBeFalse();

    componente.abrirDrawerSemCorrespondencia();
    fixture.detectChanges();
    expect(botoesAmpliar().map(b => b.getAttribute('aria-label'))).toEqual(['Ampliar foto semproduto.jpg']);

    componente.drawerSemCorrespondenciaAberto.set(false);
    componente.abrirDrawerIgnoradas();
    fixture.detectChanges();
    expect(botoesAmpliar().map(b => b.getAttribute('aria-label'))).toEqual(['Ampliar foto ignorada.jpg']);
  });

  const fotos = (quantidade: number) => Array.from({ length: quantidade }, (_, i) => `P${i}.jpg`);
  const falharNosLotes = (erro: unknown, ...lotesComFalha: number[]) => {
    let chamadas = 0;
    produtos.importarImagensLote.and.callFake((arquivos, confirmar, modo, pular) =>
      lotesComFalha.includes(++chamadas) ? throwError(() => erro) : respostaPadrao(arquivos, confirmar, modo, pular));
  };
  const tamanhosEnviados = () => produtos.importarImagensLote.calls.allArgs().map(args => args[0].length);

  it('envia a confirmação em lotes de 50 arquivos, em sequência, e soma o resumo', () => {
    selecionar(...fotos(120));
    produtos.importarImagensLote.calls.reset();

    componente.confirmarImportacao();

    expect(tamanhosEnviados()).toEqual([50, 50, 20]);
    expect(produtos.importarImagensLote.calls.allArgs().every(args => args[1] === true)).toBeTrue();
    expect(componente.resumoImportacao()!.sucesso).toBe(120);
    expect(componente.arquivos()).toEqual([]);
    expect(componente.confirmandoImportacao()).toBeFalse();
  });

  it('mostra o lote corrente, desabilita Confirmar e só chama o próximo depois da resposta', () => {
    selecionar(...fotos(120));
    produtos.importarImagensLote.calls.reset();
    const respostas: Subject<Resultado<ProdutoImportarImagensResposta>>[] = [];
    produtos.importarImagensLote.and.callFake(() => {
      const resposta = new Subject<Resultado<ProdutoImportarImagensResposta>>();
      respostas.push(resposta);
      return resposta;
    });

    componente.confirmarImportacao();
    fixture.detectChanges();

    expect(respostas.length).toBe(1);
    expect(componente.mensagemProgresso()).toBe('Enviando lote 1 de 3');
    expect(componente.progressoLotes()).toEqual({ atual: 1, total: 3 });
    expect(elemento().textContent).toContain('Enviando lote 1 de 3');
    const confirmar = Array.from(elemento().querySelectorAll('button')).find(b => b.textContent!.includes('Confirmando'))!;
    expect(confirmar.disabled).toBeTrue();

    respostas[0].next({ sucesso: true, dados: { confirmado: true, correspondidos: [], semCorrespondencia: [] } } as unknown as Resultado<ProdutoImportarImagensResposta>);
    expect(respostas.length).toBe(2);
    expect(componente.mensagemProgresso()).toBe('Enviando lote 2 de 3');
  });

  it('cancela depois do lote corrente e mantém na lista o que não foi enviado', () => {
    selecionar(...fotos(120));
    produtos.importarImagensLote.calls.reset();
    produtos.importarImagensLote.and.callFake((arquivos, confirmar, modo, pular) => {
      componente.cancelarEnvio();
      return respostaPadrao(arquivos, confirmar, modo, pular);
    });

    componente.confirmarImportacao();

    expect(produtos.importarImagensLote).toHaveBeenCalledTimes(1);
    expect(componente.resumoImportacao()!.sucesso).toBe(50);
    expect(componente.arquivos().map(a => a.name)).toEqual(fotos(120).slice(50));
    expect(componente.confirmandoImportacao()).toBeFalse();
  });

  it('marca como a conferir o lote sem resposta e continua nos seguintes', () => {
    selecionar(...fotos(120));
    produtos.importarImagensLote.calls.reset();
    falharNosLotes(new HttpErrorResponse({ status: 0 }), 2);

    componente.confirmarImportacao();
    fixture.detectChanges();

    expect(produtos.importarImagensLote).toHaveBeenCalledTimes(3);
    expect(componente.resumoImportacao()!.sucesso).toBe(70);
    expect(componente.resumoImportacao()!.naoConfirmadas.map(f => f.nomeArquivo)).toEqual(fotos(120).slice(50, 100));
    expect(componente.arquivos()).toEqual([]);
    expect(elemento().textContent).toContain('O servidor não respondeu');
    expect(elemento().textContent).toContain('A conferir');
  });

  it('para depois de dois lotes seguidos com falha e mantém o resto na lista', () => {
    selecionar(...fotos(220));
    produtos.importarImagensLote.calls.reset();
    falharNosLotes(new HttpErrorResponse({ status: 0 }), 2, 3);

    componente.confirmarImportacao();

    expect(produtos.importarImagensLote).toHaveBeenCalledTimes(3);
    expect(componente.resumoImportacao()!.sucesso).toBe(50);
    expect(componente.resumoImportacao()!.naoConfirmadas.map(f => f.nomeArquivo)).toEqual(fotos(220).slice(50, 150));
    expect(componente.arquivos().map(a => a.name)).toEqual(fotos(220).slice(150));
  });

  it('não repete a confirmação que estoura o tempo', fakeAsync(() => {
    selecionar('a.jpg');
    produtos.importarImagensLote.calls.reset();
    produtos.importarImagensLote.and.returnValue(NEVER);

    componente.confirmarImportacao();
    tick(180_000);

    expect(produtos.importarImagensLote).toHaveBeenCalledTimes(1);
    expect(componente.resumoImportacao()!.naoConfirmadas.map(f => f.nomeArquivo)).toEqual(['a.jpg']);
    tick(5_000);
  }));

  it('mantém na lista o lote recusado pela API e soma o resumo ao reenviar', () => {
    selecionar(...fotos(120));
    falharNosLotes(new HttpErrorResponse({ status: 400 }), 2);

    componente.confirmarImportacao();

    expect(componente.resumoImportacao()!.sucesso).toBe(70);
    expect(componente.resumoImportacao()!.naoConfirmadas).toEqual([]);
    expect(componente.arquivos().map(a => a.name)).toEqual(fotos(120).slice(50, 100));

    produtos.importarImagensLote.and.callFake(respostaPadrao);
    componente.confirmarImportacao();

    expect(componente.resumoImportacao()!.sucesso).toBe(120);
    expect(componente.arquivos()).toEqual([]);
  });

  it('continua repetindo a pré-visualização sem resposta', () => {
    produtos.importarImagensLote.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    selecionar('a.jpg');

    expect(produtos.importarImagensLote).toHaveBeenCalledTimes(3);
  });
});
