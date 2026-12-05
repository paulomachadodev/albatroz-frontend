import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardComponent } from './dashboard.component';
import { BotaoValoresOcultosComponent } from './botao-valores-ocultos.component';
import { PainelVendedorComponent } from './painel-vendedor/painel-vendedor.component';

type Visao = 'loja' | 'equipe';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [DashboardComponent, PainelVendedorComponent, BotaoValoresOcultosComponent],
  templateUrl: './inicio.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class InicioComponent {
  private readonly auth = inject(AuthService);

  readonly podeVerLoja = this.auth.temPermissao('dashboard:ler');
  readonly podeVerEquipe = this.auth.temPermissao('painel_acesso:ler');
  readonly visoes: { valor: Visao; rotulo: string }[] = [
    { valor: 'loja', rotulo: 'Painel da loja' },
    { valor: 'equipe', rotulo: 'Painel da equipe' }
  ];

  visao = signal<Visao>(this.podeVerLoja ? 'loja' : 'equipe');
  primeiroNome = computed(() => this.auth.usuario()?.nome?.split(' ')[0] ?? 'Visitante');
}
