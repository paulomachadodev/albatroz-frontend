import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-botao-ajuda',
  standalone: true,
  imports: [RouterLink],
  template: `
    <a [routerLink]="['/central-ajuda', artigo()]" class="btn-ghost" title="Ajuda desta tela" aria-label="Ajuda desta tela">
      <span class="material-symbols-outlined text-xl text-primary" aria-hidden="true">help</span>
      Ajuda
    </a>
  `,
  host: { class: 'inline-block' }
})
export class BotaoAjudaComponent {
  artigo = input.required<string>();
}
