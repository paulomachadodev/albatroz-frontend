import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../../../../shared/components/spinner/spinner.component';
import { ConexaoMetaService } from '../../services/conexao-meta.service';

@Component({
  selector: 'app-retorno-redes-sociais',
  standalone: true,
  imports: [RouterLink, BreadcrumbComponent, PageHeaderComponent, SpinnerComponent],
  template: `
    <div class="flex-1 overflow-y-auto bg-background-light dark:bg-background-dark px-4 sm:px-6 lg:px-8 xl:px-10 py-6 lg:py-8">
      <div class="w-full space-y-8">
        <app-breadcrumb [itens]="[{label:'Início',rota:'/dashboard'},{label:'Configurações',rota:'/configuracoes'},{label:'Integração Meta',rota:'/configuracoes/meta'},{label:'Facebook e Instagram',rota:'/configuracoes/redes-sociais'},{label:'Retorno da Meta'}]" />
        <app-page-header titulo="Conexão com a Meta" subtitulo="Retorno da autorização do Facebook e do Instagram." />
        <section class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6" aria-live="polite">
          @if (erro()) {
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-bold text-slate-900 dark:text-white">Conexão não concluída</h2>
              <span class="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">Com erro</span>
            </div>
            <p role="alert" class="text-sm text-red-600">{{ erro() }}</p>
            <div class="flex flex-wrap items-center gap-3">
              <a routerLink="/configuracoes/redes-sociais" class="px-4 py-2 rounded-lg bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-all">Voltar para Redes sociais</a>
            </div>
          } @else {
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-bold text-slate-900 dark:text-white">Concluindo a conexão</h2>
              <span class="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400">Em andamento</span>
            </div>
            <p role="status" class="text-sm text-slate-500 dark:text-slate-400">Validando a autorização com a Meta. Não feche esta página.</p>
            <app-spinner tamanho="md" class="block" />
          }
        </section>
      </div>
    </div>
  `,
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class RetornoRedesSociaisComponent {
  private readonly rota = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(ConexaoMetaService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  readonly erro = signal<string | null>(null);

  constructor() {
    const parametros = this.rota.snapshot.queryParamMap;
    const state = parametros.get('state') ?? '';
    const codigo = parametros.get('code');
    const erroProvedor = parametros.get('error') ?? parametros.get('error_reason');
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
    if (!state) {
      this.erro.set('O retorno da Meta não trouxe os dados esperados. Inicie a conexão novamente.');
      return;
    }
    this.service.concluir({ codigo, state, erroProvedor }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        if (res.sucesso && res.dados) {
          this.toast.sucesso('Conta Meta conectada.', 'Selecione a Página e o Instagram que a empresa vai usar.');
          void this.router.navigate(['/configuracoes/redes-sociais'], { replaceUrl: true });
        } else {
          this.erro.set('Não foi possível concluir a conexão.');
        }
      },
      error: erro => this.erro.set(this.toast.mensagemServidor(erro, 'Não foi possível concluir a conexão.'))
    });
  }
}
