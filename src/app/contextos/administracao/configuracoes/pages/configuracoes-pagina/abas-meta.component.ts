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
    <nav class="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700 overflow-x-auto" aria-label="Integração Meta">
      @for (aba of abas(); track aba.rota) {
        <a [routerLink]="aba.rota" routerLinkActive #ativa="routerLinkActive" ariaCurrentWhenActive="page"
           class="pb-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap"
           [class.border-primary]="ativa.isActive" [class.text-primary]="ativa.isActive"
           [class.border-transparent]="!ativa.isActive" [class.text-slate-500]="!ativa.isActive">{{ aba.titulo }}</a>
      }
    </nav>
  `,
  host: { class: 'block' }
})
export class AbasMetaComponent {
  private readonly auth = inject(AuthService);
  readonly abas = computed(() => ABAS_META.filter(aba => this.auth.temPermissao(aba.permissao)));
}
