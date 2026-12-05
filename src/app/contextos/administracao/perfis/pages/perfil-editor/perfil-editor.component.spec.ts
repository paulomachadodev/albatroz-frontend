import { TestBed } from '@angular/core/testing';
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
});
