import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ListasListaComponent } from './listas-lista.component';
import { ListasEscolaresService } from '../../services/listas-escolares.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { AuthService } from '../../../../../core/auth/auth.service';

describe('ListasListaComponent regerar PDFs', () => {
  let service: jasmine.SpyObj<ListasEscolaresService>;
  let confirm: jasmine.SpyObj<ConfirmService>;
  let toast: jasmine.SpyObj<ToastService>;
  let permissoes: string[];

  function criar() {
    const fixture = TestBed.createComponent(ListasListaComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    permissoes = [];
    service = jasmine.createSpyObj('ListasEscolaresService', ['listar', 'listarAnosLetivos', 'regerarPdfs', 'buscarEscolasComCotacao', 'buscarSeriesComCotacao']);
    service.listar.and.returnValue(of({ sucesso: true, dados: { dados: [], totalRegistros: 0, paginaAtual: 1, totalPaginas: 1 } } as any));
    service.listarAnosLetivos.and.returnValue(of({ sucesso: true, dados: [2026] } as any));
    service.regerarPdfs.and.returnValue(of({ sucesso: true, dados: { sucesso: true } } as any));
    confirm = jasmine.createSpyObj('ConfirmService', ['confirmar']);
    toast = jasmine.createSpyObj('ToastService', ['sucesso', 'aviso', 'erroServidor']);

    TestBed.configureTestingModule({
      imports: [ListasListaComponent],
      providers: [
        provideRouter([]),
        { provide: ListasEscolaresService, useValue: service },
        { provide: ConfirmService, useValue: confirm },
        { provide: ToastService, useValue: toast },
        { provide: AuthService, useValue: { temPermissao: (p: string) => permissoes.includes(p) } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } }
      ]
    });
  });

  function botao(fixture: any): HTMLButtonElement | undefined {
    return Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find(b => b.textContent?.includes('Gerar PDFs de novo'));
  }

  it('oculta o botao sem permissao', () => {
    const fixture = criar();
    expect(botao(fixture)).toBeUndefined();
  });

  it('mostra o botao com permissao', () => {
    permissoes = ['cotacoes:administrar'];
    const fixture = criar();
    expect(botao(fixture)).toBeDefined();
  });

  it('confirmar chama o service uma vez e avisa sucesso', async () => {
    permissoes = ['cotacoes:administrar'];
    confirm.confirmar.and.resolveTo(true);
    const fixture = criar();
    await fixture.componentInstance.regerarPdfs();
    expect(service.regerarPdfs).toHaveBeenCalledTimes(1);
    expect(toast.sucesso).toHaveBeenCalledWith('Os PDFs estão sendo gerados. Pode seguir usando o sistema.');
  });

  it('cancelar nao chama o service', async () => {
    permissoes = ['cotacoes:administrar'];
    confirm.confirmar.and.resolveTo(false);
    const fixture = criar();
    await fixture.componentInstance.regerarPdfs();
    expect(service.regerarPdfs).not.toHaveBeenCalled();
  });
});
