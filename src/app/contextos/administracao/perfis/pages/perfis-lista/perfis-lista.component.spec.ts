import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PerfisListaComponent } from './perfis-lista.component';
import { PerfisService } from '../../services/perfis.service';
import { Perfil } from '../../models/perfil.model';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';

const PERFIS: Perfil[] = [
  { id: 1, nome: 'Administrador', descricao: 'Acesso total', permissoes: [] },
  { id: 2, nome: 'Vendedor', descricao: 'Balcão e orçamento', permissoes: [] },
  { id: 3, nome: 'Gerência', descricao: 'Loja', permissoes: [] }
];

describe('PerfisListaComponent', () => {
  let service: jasmine.SpyObj<PerfisService>;
  let confirm: jasmine.SpyObj<ConfirmService>;
  let navegar: jasmine.Spy;
  let fixture: ComponentFixture<PerfisListaComponent>;

  function criar(permissoes: string[], perfis: Perfil[] = PERFIS) {
    service = jasmine.createSpyObj<PerfisService>('PerfisService', ['listar', 'inativar']);
    service.estadoLista = null;
    service.listar.and.returnValue(of({ sucesso: true, dados: perfis }));
    service.inativar.and.returnValue(of({ sucesso: true }));
    confirm = jasmine.createSpyObj<ConfirmService>('ConfirmService', ['confirmar']);
    confirm.confirmar.and.resolveTo(true);
    TestBed.configureTestingModule({
      imports: [PerfisListaComponent],
      providers: [
        provideRouter([]),
        { provide: PerfisService, useValue: service },
        { provide: ConfirmService, useValue: confirm },
        { provide: AuthService, useValue: { temPermissao: (chave: string) => permissoes.includes(chave) } },
        { provide: ToastService, useValue: { sucesso: () => undefined, erroServidor: () => undefined } }
      ]
    });
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(PerfisListaComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const elemento = () => fixture.nativeElement as HTMLElement;
  const linhas = () => Array.from(elemento().querySelectorAll<HTMLTableRowElement>('tbody tr'));
  const botao = (titulo: string) => linhas()[0].querySelector<HTMLButtonElement>(`app-btn-icone button[aria-label="${titulo}"]`);

  it('filtra por nome ou descricao sem diferenciar acento e limpa o filtro', () => {
    const componente = criar(['perfis:editar']);
    componente.filtroBusca = 'balcao';
    componente.aplicarFiltros();
    fixture.detectChanges();
    expect(linhas().length).toBe(1);
    expect(linhas()[0].textContent).toContain('Vendedor');

    componente.filtroBusca = 'gerencia';
    componente.aplicarFiltros();
    expect(componente.itens().map(perfil => perfil.id)).toEqual([3]);

    componente.limparFiltros();
    expect(componente.filtrados().length).toBe(3);
  });

  it('pagina no cliente e volta para a primeira pagina ao filtrar', () => {
    const muitos = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, nome: `Perfil ${i + 1}`, permissoes: [] }));
    const componente = criar([], muitos);
    expect(componente.itens().length).toBe(10);
    componente.irParaPagina(3);
    expect(componente.itens().length).toBe(3);
    componente.filtroBusca = 'Perfil 2';
    componente.aplicarFiltros();
    expect(componente.paginaAtual()).toBe(1);
    expect(componente.filtrados().length).toBe(5);
  });

  it('mostra editar e inativar como icones e o clique no botao nao dispara a linha', async () => {
    criar(['perfis:editar']);
    expect(botao('Editar')?.textContent?.trim()).toBe('edit');
    expect(botao('Inativar')?.textContent?.trim()).toBe('block');

    botao('Inativar')!.click();
    await fixture.whenStable();
    expect(confirm.confirmar).toHaveBeenCalled();
    expect(service.inativar).toHaveBeenCalledWith(1);
    expect(navegar).not.toHaveBeenCalled();

    botao('Editar')!.click();
    expect(navegar).toHaveBeenCalledOnceWith(['/perfis', 1]);
  });

  it('abre o editor ao clicar em qualquer ponto da linha', () => {
    criar(['perfis:editar']);
    linhas()[0].querySelectorAll('td')[1].click();
    expect(navegar).toHaveBeenCalledOnceWith(['/perfis', 1]);
  });

  it('sem perfis editar so oferece ver o perfil', () => {
    criar(['perfis:ler']);
    expect(botao('Ver perfil')).not.toBeNull();
    expect(botao('Editar')).toBeNull();
    expect(botao('Inativar')).toBeNull();
  });
});
