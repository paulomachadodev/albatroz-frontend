import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HistoricoProdutoComponent } from './historico-produto.component';
import { ProdutosService } from '../../services/produtos.service';
import { ToastService } from '../../../../core/feedback/toast.service';
import {
  AreaHistoricoProduto, GrupoHistoricoProduto, OperacaoHistoricoProduto, RegistroHistoricoProduto
} from '../../models/historico-produto.model';

function paginaCom(dados: RegistroHistoricoProduto[]) {
  return of({ sucesso: true, dados: { dados, paginaAtual: 1, totalPaginas: dados.length ? 1 : 0, totalRegistros: dados.length, registrosPorPagina: 20 } });
}

describe('HistoricoProdutoComponent', () => {
  let produtos: jasmine.SpyObj<ProdutosService>;
  let toast: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    produtos = jasmine.createSpyObj<ProdutosService>('ProdutosService', ['obterHistorico']);
    toast = jasmine.createSpyObj<ToastService>('ToastService', ['erroServidor']);
    TestBed.configureTestingModule({
      providers: [{ provide: ProdutosService, useValue: produtos }, { provide: ToastService, useValue: toast }]
    });
  });

  function abrir() {
    const fixture = TestBed.createComponent(HistoricoProdutoComponent);
    fixture.componentRef.setInput('idProduto', 10);
    fixture.detectChanges();
    return fixture;
  }

  it('carrega a primeira página e mostra usuário, área e valores formatados', () => {
    produtos.obterHistorico.and.returnValue(paginaCom([{
      id: 1, criadoEm: '2026-12-05T12:00:00+00:00', nomeUsuario: 'Maria', area: AreaHistoricoProduto.Web,
      operacao: OperacaoHistoricoProduto.Alteracao, uidOperacao: 'a',
      alteracoes: [{ grupo: GrupoHistoricoProduto.Web, chave: 0, item: null, campo: 'disponivel_site', rotulo: 'Publicado no site', antes: '0', depois: '1' }]
    }]));
    const elemento = abrir().nativeElement as HTMLElement;
    expect(produtos.obterHistorico).toHaveBeenCalledOnceWith(10, 1, 20);
    for (const esperado of ['05/12/2026 09:00', 'Maria', 'Web', 'Publicado no site', 'Não', 'Sim']) {
      expect(elemento.textContent).toContain(esperado);
    }
  });

  it('mostra o estado vazio', () => {
    produtos.obterHistorico.and.returnValue(paginaCom([]));
    expect((abrir().nativeElement as HTMLElement).textContent).toContain('Nenhuma alteração registrada.');
  });

  it('não confunde falha de carregamento com histórico vazio', () => {
    produtos.obterHistorico.and.returnValue(throwError(() => new Error('falha')));
    const elemento = abrir().nativeElement as HTMLElement;
    expect(elemento.textContent).toContain('Não foi possível carregar o histórico.');
    expect(elemento.querySelector('app-listagem-paginada')?.classList).toContain('hidden');
    expect(toast.erroServidor).toHaveBeenCalled();
  });

  it('recarrega a mesma página em Tentar novamente', () => {
    produtos.obterHistorico.and.returnValue(paginaCom([]));
    const fixture = abrir();
    produtos.obterHistorico.and.returnValue(throwError(() => new Error('falha')));
    fixture.componentInstance.carregar(3);
    fixture.detectChanges();
    produtos.obterHistorico.calls.reset();
    produtos.obterHistorico.and.returnValue(paginaCom([]));
    const elemento = fixture.nativeElement as HTMLElement;
    const botao = Array.from(elemento.querySelectorAll('button')).find(item => item.textContent?.trim() === 'Tentar novamente');
    botao!.click();
    fixture.detectChanges();
    expect(produtos.obterHistorico).toHaveBeenCalledOnceWith(10, 3, 20);
    expect(elemento.textContent).not.toContain('Não foi possível carregar o histórico.');
  });

  it('troca a miniatura que falhou por Imagem indisponível e tenta de novo ao recarregar', () => {
    produtos.obterHistorico.and.returnValue(paginaCom([{
      id: 2, criadoEm: '2026-12-05T12:00:00+00:00', nomeUsuario: 'Maria', area: AreaHistoricoProduto.Fotos,
      operacao: OperacaoHistoricoProduto.Alteracao, uidOperacao: 'b',
      alteracoes: [{ grupo: GrupoHistoricoProduto.Foto, chave: 9, item: 'x.jpg', campo: 'url', rotulo: 'Arquivo', antes: null, depois: 'data:image/png;base64,invalido' }]
    }]));
    const fixture = abrir();
    const elemento = fixture.nativeElement as HTMLElement;
    elemento.querySelectorAll('img').forEach(imagem => imagem.dispatchEvent(new Event('error')));
    fixture.detectChanges();
    expect(elemento.querySelector('img')).toBeNull();
    expect(elemento.textContent).toContain('Imagem indisponível');
    fixture.componentInstance.carregar(1);
    expect(fixture.componentInstance.imagemIndisponivel('data:image/png;base64,invalido')).toBeFalse();
  });

  it('volta para a primeira página ao mudar o tamanho e recarrega quando a versão muda', () => {
    produtos.obterHistorico.and.returnValue(paginaCom([]));
    const fixture = abrir();
    fixture.componentInstance.carregar(2);
    fixture.componentInstance.mudarTamanho(50);
    expect(produtos.obterHistorico.calls.mostRecent().args).toEqual([10, 1, 50]);
    produtos.obterHistorico.calls.reset();
    fixture.componentRef.setInput('versao', 1);
    fixture.detectChanges();
    expect(produtos.obterHistorico).toHaveBeenCalledOnceWith(10, 1, 50);
  });
});
