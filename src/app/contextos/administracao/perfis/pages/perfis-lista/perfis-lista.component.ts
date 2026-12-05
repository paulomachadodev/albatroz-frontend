import { Component, OnInit, computed, inject, signal } from '@angular/core';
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

@Component({
  selector: 'app-perfis-lista',
  standalone: true,
  imports: [BtnIconeComponent, PageHeaderComponent, ThOrdenavelComponent, BreadcrumbComponent],
  templateUrl: './perfis-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class PerfisListaComponent implements OnInit {
  carregando = signal(true);
  itens = signal<Perfil[]>([]);
  ordenacaoAtual = signal<Ordenacao | null>(null);

  itensOrdenados = computed(() => {
    const ordenacao = this.ordenacaoAtual();
    const lista = [...this.itens()];
    if (!ordenacao) return lista;
    const dir = ordenacao.direcao === 'asc' ? 1 : -1;
    return lista.sort((a, b) => {
      const va = ordenacao.campo === 'descricao' ? (a.descricao ?? '') : a.nome;
      const vb = ordenacao.campo === 'descricao' ? (b.descricao ?? '') : b.nome;
      return va.localeCompare(vb) * dir;
    });
  });

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly podeCriar = this.auth.temPermissao('perfis:criar');
  readonly podeEditar = this.auth.temPermissao('perfis:editar');

  constructor(
    private perfisService: PerfisService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.perfisService.listar().subscribe({
      next: res => {
        this.itens.set(res.dados ?? []);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar os perfis.');
        this.carregando.set(false);
      }
    });
  }

  aoOrdenar(ordenacao: Ordenacao) {
    this.ordenacaoAtual.set(ordenacao);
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
