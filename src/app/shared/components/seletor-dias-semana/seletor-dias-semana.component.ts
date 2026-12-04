import { Component, input, model } from '@angular/core';
import { DIAS_SEMANA, DIAS_UTEIS, FINS_DE_SEMANA, TODOS_OS_DIAS, alternarDia, diaMarcado } from '../../utils/horario-acesso.util';

@Component({
  selector: 'app-seletor-dias-semana',
  standalone: true,
  templateUrl: './seletor-dias-semana.component.html',
  host: { class: 'block' }
})
export class SeletorDiasSemanaComponent {
  valor = model<number>(0);
  desabilitado = input<boolean>(false);
  atalhos = input<boolean>(true);

  readonly dias = DIAS_SEMANA;
  readonly opcoesAtalho = [
    { rotulo: 'Seg a sex', mascara: DIAS_UTEIS },
    { rotulo: 'Fins de semana', mascara: FINS_DE_SEMANA },
    { rotulo: 'Todos os dias', mascara: TODOS_OS_DIAS }
  ];

  marcado(bit: number): boolean {
    return diaMarcado(this.valor(), bit);
  }

  alternar(bit: number): void {
    if (this.desabilitado()) return;
    this.valor.set(alternarDia(this.valor(), bit));
  }

  aplicarAtalho(mascara: number): void {
    if (this.desabilitado()) return;
    this.valor.set(mascara);
  }
}
