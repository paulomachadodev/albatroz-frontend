import { Component, inject } from '@angular/core';
import { BtnIconeComponent } from '../../shared/components/btn-icone/btn-icone.component';
import { ValoresOcultosService } from './valores-ocultos.service';

@Component({
  selector: 'app-botao-valores-ocultos',
  standalone: true,
  imports: [BtnIconeComponent],
  template: `
    <app-btn-icone [icone]="valores.ocultos() ? 'visibility_off' : 'visibility'"
                   [titulo]="valores.ocultos() ? 'Mostrar valores' : 'Ocultar valores'"
                   (clicar)="valores.alternar()" />
  `,
  host: { class: 'inline-block shrink-0' }
})
export class BotaoValoresOcultosComponent {
  readonly valores = inject(ValoresOcultosService);
}
