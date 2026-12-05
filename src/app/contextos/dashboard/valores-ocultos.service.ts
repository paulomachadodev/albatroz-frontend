import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

export const REAIS_OCULTOS = 'R$ ••••';
export const QUANTIDADE_OCULTA = '••••';

const PREFIXO_DA_PREFERENCIA = 'albatroz.dashboard.valores-ocultos';
const VISIVEIS = '0';
const OCULTOS = '1';

@Injectable({ providedIn: 'root' })
export class ValoresOcultosService {
  private readonly auth = inject(AuthService);
  private readonly alteracoes = signal(0);

  readonly ocultos = computed(() => {
    this.alteracoes();
    return localStorage.getItem(this.chave()) !== VISIVEIS;
  });

  alternar(): void {
    localStorage.setItem(this.chave(), this.ocultos() ? VISIVEIS : OCULTOS);
    this.alteracoes.update(total => total + 1);
  }

  private chave(): string {
    return `${PREFIXO_DA_PREFERENCIA}.${this.auth.usuario()?.id ?? 0}`;
  }
}
