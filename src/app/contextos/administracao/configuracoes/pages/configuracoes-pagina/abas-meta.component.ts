import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../../../core/auth/auth.service';

export interface AbaMeta {
  rota: string;
  titulo: string;
  permissao: string;
}

export const ABAS_META: AbaMeta[] = [
  { rota: '/configuracoes/meta', titulo: 'Aplicativo', permissao: 'integracoes_sociais:ler' },
  { rota: '/configuracoes/redes-sociais', titulo: 'Facebook e Instagram', permissao: 'integracoes_sociais:ler' },
  { rota: '/configuracoes/whatsapp-meta', titulo: 'WhatsApp (API oficial)', permissao: 'whatsapp_meta:ler' }
];

@Component({
  selector: 'app-abas-meta',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="border-b border-slate-200 dark:border-slate-800">
      <nav class="flex gap-6 overflow-x-auto" aria-label="Integração Meta">
        @for (aba of abas(); track aba.rota) {
          <a [routerLink]="aba.rota" routerLinkActive="border-primary text-primary" ariaCurrentWhenActive="page"
             class="pb-3 text-sm font-bold border-b-2 border-transparent text-slate-500 transition-colors whitespace-nowrap">{{ aba.titulo }}</a>
        }
      </nav>
    </div>
  `
})
export class AbasMetaComponent {
  private readonly auth = inject(AuthService);
  readonly abas = computed(() => ABAS_META.filter(aba => this.auth.temPermissao(aba.permissao)));
}
