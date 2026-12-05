import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PerfisService } from '../../services/perfis.service';
import { Perfil } from '../../models/perfil.model';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { Ordenacao, ThOrdenavelComponent } from '../../../../../shared/components/th-ordenavel/th-ordenavel.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ListagemPaginadaComponent } from '../../../../../shared/components/listagem-paginada/listagem-paginada.component';

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

@Component({
  selector: 'app-perfis-lista',
  standalone: true,
  imports: [FormsModule, ListagemPaginadaComponent, BtnIconeComponent, PageHeaderComponent, ThOrdenavelComponent, BreadcrumbComponent],
  templateUrl: './perfis-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class PerfisListaComponent implements OnInit {
  private readonly perfisService = inject(PerfisService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);

  readonly podeCriar = this.auth.temPermissao('perfis:criar');
  readonly podeEditar = this.auth.temPermissao('perfis:editar');

  carregando = signal(true);
  perfis = signal<Perfil[]>([]);
  ordenacaoAtual = signal<Ordenacao | null>(null);
  busca = signal('');
  tamanhoPagina = signal(10);
  private readonly paginaPedida = signal(1);

  filtroBusca = '';

  filtrados = computed(() => {
    const termo = normalizar(this.busca());
    const lista = this.perfis().filter(perfil =>
      normalizar(perfil.nome).includes(termo) || normalizar(perfil.descricao ?? '').includes(termo));
    const ordenacao = this.ordenacaoAtual();
    if (!ordenacao) return lista;
    const sentido = ordenacao.direcao === 'asc' ? 1 : -1;
    const valor = (perfil: Perfil) => ordenacao.campo === 'descricao' ? (perfil.descricao ?? '') : perfil.nome;
    return lista.sort((a, b) => valor(a).localeCompare(valor(b), 'pt-BR') * sentido);
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / this.tamanhoPagina())));
  paginaAtual = computed(() => Math.min(this.paginaPedida(), this.totalPaginas()));
  itens = computed(() => {
    const inicio = (this.paginaAtual() - 1) * this.tamanhoPagina();
    return this.filtrados().slice(inicio, inicio + this.tamanhoPagina());
  });

  ngOnInit() {
    const estado = this.perfisService.estadoLista;
    if (estado) {
      this.filtroBusca = estado.busca;
      this.busca.set(estado.busca);
      this.tamanhoPagina.set(estado.tamanhoPagina);
      this.paginaPedida.set(estado.pagina);
    }
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.perfisService.listar().subscribe({
      next: res => {
        this.perfis.set(res.dados ?? []);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar os perfis.');
        this.carregando.set(false);
      }
    });
  }

  aplicarFiltros() {
    this.busca.set(this.filtroBusca);
    this.irParaPagina(1);
  }

  limparFiltros() {
    this.filtroBusca = '';
    this.ordenacaoAtual.set(null);
    this.aplicarFiltros();
  }

  aoOrdenar(ordenacao: Ordenacao) {
    this.ordenacaoAtual.set(ordenacao);
    this.irParaPagina(1);
  }

  irParaPagina(pagina: number) {
    this.paginaPedida.set(pagina);
    this.perfisService.estadoLista = { busca: this.busca(), pagina, tamanhoPagina: this.tamanhoPagina() };
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.irParaPagina(1);
  }

  abrirCriar() {
    void this.router.navigate(['/perfis', 'novo']);
  }

  abrirPerfil(perfil: Perfil) {
    void this.router.navigate(['/perfis', perfil.id]);
  }

  async inativar(perfil: Perfil) {
    if (!this.podeEditar) return;
    const confirmado = await this.confirm.confirmar(
      'Inativar perfil?',
      `O perfil ${perfil.nome} deixa de ficar disponível para os usuários.`,
      { textoConfirmar: 'Inativar' }
    );
    if (!confirmado) return;

    this.perfisService.inativar(perfil.id).subscribe({
      next: () => {
        this.toast.sucesso('Perfil inativado.');
        this.carregar();
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível inativar o perfil.')
    });
  }
}
