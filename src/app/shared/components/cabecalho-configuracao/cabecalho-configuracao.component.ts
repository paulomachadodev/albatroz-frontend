import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../page-header/page-header.component';

@Component({
  selector: 'app-cabecalho-configuracao',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent],
  templateUrl: './cabecalho-configuracao.component.html',
  host: { class: 'block' }
})
export class CabecalhoConfiguracaoComponent {
  titulo = input.required<string>();
  subtitulo = input<string>('');
}
