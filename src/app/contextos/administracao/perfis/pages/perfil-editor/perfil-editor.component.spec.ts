import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PerfilEditorComponent, agruparPermissoes } from './perfil-editor.component';
import { PerfisService } from '../../services/perfis.service';
import { Permissao } from '../../models/perfil.model';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';

const CATALOGO: Permissao[] = [
  { id: 1, recurso: 'produtos_web', acao: 'ler', descricao: '', grupo: 'Produto', rotulo: 'Aba Web e fotos', ordem: 0 },
  { id: 2, recurso: 'produtos_web', acao: 'editar', descricao: '', grupo: 'Produto', rotulo: 'Aba Web e fotos', ordem: 1 },
  { id: 3, recurso: 'produtos_geral', acao: 'ler', descricao: '', grupo: 'Produto', rotulo: 'Aba Geral', ordem: 2 },
  { id: 4, recurso: 'balanco', acao: 'aprovar', descricao: '', grupo: 'Estoque', rotulo: 'Balanço', ordem: 3 }
];

describe('PerfilEditorComponent', () => {
  let service: jasmine.SpyObj<PerfisService>;

  async function criar(id: string | null, permissoes: string[]) {
    service = jasmine.createSpyObj<PerfisService>('PerfisService', ['listar', 'listarPermissoes', 'criar', 'atualizar', 'atribuirPermissoes']);
    service.listar.and.returnValue(of({ sucesso: true, dados: [{ id: 7, nome: 'Vendedor', permissoes: [CATALOGO[0]] }] }));
    service.listarPermissoes.and.returnValue(of({ sucesso: true, dados: CATALOGO }));
    service.criar.and.returnValue(of({ sucesso: true, dados: { id: 9, nome: 'Caixa', permissoes: [] } }));
    service.atualizar.and.returnValue(of({ sucesso: true }) as never);
    service.atribuirPermissoes.and.returnValue(of({ sucesso: true }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } },
        { provide: PerfisService, useValue: service },
        { provide: AuthService, useValue: { usuario: () => ({ id: 1 }), empresaIdAtual: () => 1, temPermissao: (chave: string) => permissoes.includes(chave) } },
        { provide: ToastService, useValue: { sucesso: () => undefined, erro: () => undefined, erroServidor: () => undefined } },
        { provide: ConfirmService, useValue: { confirmar: () => Promise.resolve(true) } }
      ]
    });
    const fixture = TestBed.createComponent(PerfilEditorComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('agrupa na ordem recebida com uma linha por rotulo', () => {
    const grupos = agruparPermissoes(CATALOGO);
    expect(grupos.map(grupo => grupo.nome)).toEqual(['Produto', 'Estoque']);
    expect(grupos[0].linhas.map(linha => linha.rotulo)).toEqual(['Aba Web e fotos', 'Aba Geral']);
    expect(grupos[0].linhas[0].permissoes.map(permissao => permissao.acao)).toEqual(['ler', 'editar']);
  });

  it('marca ler junto com outra acao e marca grupo e linha inteiros', async () => {
    const componente = (await criar('7', ['perfis:editar'])).componentInstance;
    const [produto] = componente.grupos();
    componente.alternarLinha(produto.linhas[0], false);
    componente.alternarPermissao(produto.linhas[0], CATALOGO[1], true);
    expect(Array.from(componente.selecionadas()).sort()).toEqual([1, 2]);
    componente.alternarGrupo(produto, true);
    expect(componente.grupoMarcado(produto)).toBeTrue();
    expect(componente.alterado()).toBeTrue();
  });

  it('salva dados e permissoes do perfil existente', async () => {
    const componente = (await criar('7', ['perfis:editar'])).componentInstance;
    componente.alternarPermissao(componente.grupos()[1].linhas[0], CATALOGO[3], true);
    componente.salvar();
    expect(service.atualizar).toHaveBeenCalledOnceWith(7, { nome: 'Vendedor', descricao: undefined });
    expect(service.atribuirPermissoes).toHaveBeenCalledOnceWith(7, { permissaoIds: [1, 4] });
    expect(componente.alterado()).toBeFalse();
  });

  it('cria copiando permissoes e abre a pagina do perfil criado', async () => {
    const componente = (await criar(null, ['perfis:criar'])).componentInstance;
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    componente.nome = 'Caixa';
    componente.idPerfilOrigem = 7;
    componente.salvar();
    expect(service.criar).toHaveBeenCalledOnceWith({ nome: 'Caixa', descricao: undefined, idPerfilOrigem: 7 });
    expect(service.listarPermissoes).not.toHaveBeenCalled();
    expect(navegar).toHaveBeenCalledWith(['/perfis', 9]);
  });

  it('somente leitura nao altera nem mostra Salvar', async () => {
    const fixture = await criar('7', []);
    const componente = fixture.componentInstance;
    componente.alternarGrupo(componente.grupos()[0], true);
    componente.salvar();
    expect(Array.from(componente.selecionadas())).toEqual([1]);
    expect(service.atualizar).not.toHaveBeenCalled();
    expect(Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).some(botao => botao.textContent?.includes('Salvar'))).toBeFalse();
  });

  describe('clique real na tela', () => {
    function interruptor(fixture: ComponentFixture<PerfilEditorComponent>, rotulo: string) {
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`input[aria-label="${rotulo}"]`)!;
      return { input, visivel: input.nextElementSibling as HTMLElement };
    }

    async function clicar(fixture: ComponentFixture<PerfilEditorComponent>, elemento: HTMLElement) {
      elemento.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const marcadas = (fixture: ComponentFixture<PerfilEditorComponent>) => Array.from(fixture.componentInstance.selecionadas()).sort();

    it('liga e desliga uma acao', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      const editar = interruptor(fixture, 'Editar em Aba Web e fotos');
      await clicar(fixture, editar.visivel);
      expect(marcadas(fixture)).toEqual([1, 2]);
      expect(editar.input.checked).toBeTrue();
      await clicar(fixture, editar.visivel);
      expect(marcadas(fixture)).toEqual([1]);
      expect(editar.input.checked).toBeFalse();
    });

    it('marca a linha inteira', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      const linha = interruptor(fixture, 'Marcar tudo em Aba Web e fotos');
      await clicar(fixture, linha.visivel);
      expect(marcadas(fixture)).toEqual([1, 2]);
      expect(linha.input.checked).toBeTrue();
      expect(interruptor(fixture, 'Editar em Aba Web e fotos').input.checked).toBeTrue();
    });

    it('marca o grupo inteiro', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      const grupo = interruptor(fixture, 'Marcar todo o grupo Produto');
      await clicar(fixture, grupo.visivel);
      expect(marcadas(fixture)).toEqual([1, 2, 3]);
      expect(grupo.input.checked).toBeTrue();
    });

    it('alterna uma unica vez ao clicar no texto', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      const textos = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('label'));
      await clicar(fixture, textos.find(texto => texto.textContent?.trim() === 'Editar')!);
      expect(marcadas(fixture)).toEqual([1, 2]);
    });

    it('item com uma acao tem um unico interruptor', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      const raiz = fixture.nativeElement as HTMLElement;
      expect(raiz.querySelector('input[aria-label="Marcar tudo em Aba Geral"]')).toBeNull();
      await clicar(fixture, interruptor(fixture, 'Ver em Aba Geral').visivel);
      expect(marcadas(fixture)).toEqual([1, 3]);
    });

    it('envia no salvar os ids marcados por clique', async () => {
      const fixture = await criar('7', ['perfis:editar']);
      await clicar(fixture, interruptor(fixture, 'Editar em Aba Web e fotos').visivel);
      await clicar(fixture, interruptor(fixture, 'Aprovar em Balanço').visivel);
      const salvar = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(botao => botao.textContent?.includes('Salvar'))!;
      await clicar(fixture, salvar);
      expect(service.atribuirPermissoes).toHaveBeenCalledTimes(1);
      expect([...service.atribuirPermissoes.calls.mostRecent().args[1].permissaoIds].sort()).toEqual([1, 2, 4]);
    });

    it('indica grupo apenas de visualizacao', async () => {
      const componente = (await criar('7', ['perfis:editar'])).componentInstance;
      const [produto, estoque] = componente.grupos();
      expect(componente.somenteVisualizacao(produto)).toBeFalse();
      expect(componente.somenteVisualizacao(estoque)).toBeFalse();
      expect(componente.somenteVisualizacao({ nome: 'Inicio', linhas: [produto.linhas[1]] })).toBeTrue();
    });

    it('nao altera quando somente leitura', async () => {
      const fixture = await criar('7', []);
      await clicar(fixture, interruptor(fixture, 'Editar em Aba Web e fotos').visivel);
      expect(marcadas(fixture)).toEqual([1]);
    });
  });
});
