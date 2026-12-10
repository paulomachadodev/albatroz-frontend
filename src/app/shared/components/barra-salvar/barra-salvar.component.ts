import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { SpinnerComponent } from '../spinner/spinner.component';

@Component({
  selector: 'app-barra-salvar',
  standalone: true,
  imports: [SpinnerComponent],
  templateUrl: './barra-salvar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block sticky bottom-4 z-20 empty:hidden' }
})
export class BarraSalvarComponent {
  alterado = input<boolean>(false);
  salvando = input<boolean>(false);
  desabilitado = input<boolean>(false);
  podeEditar = input<boolean>(true);
  comDescartar = input<boolean>(false);
  rotuloSalvar = input<string>('Salvar');

  salvar = output<void>();
  descartar = output<void>();
}
