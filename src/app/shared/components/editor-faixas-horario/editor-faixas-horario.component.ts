import { Component, computed, input, model } from '@angular/core';
import { FaixaHorario } from '../../models/horario-acesso.model';
import { TODOS_OS_DIAS, faixaEmBranco, horarioDaLojaParaDias, resumoFaixa, resumoHorario, validarFaixas } from '../../utils/horario-acesso.util';
import { BtnIconeComponent } from '../btn-icone/btn-icone.component';
import { SeletorDiasSemanaComponent } from '../seletor-dias-semana/seletor-dias-semana.component';

@Component({
  selector: 'app-editor-faixas-horario',
  standalone: true,
  imports: [SeletorDiasSemanaComponent, BtnIconeComponent],
  templateUrl: './editor-faixas-horario.component.html',
  host: { class: 'block' }
})
export class EditorFaixasHorarioComponent {
  faixas = model<FaixaHorario[]>([]);
  referencia = input<FaixaHorario[]>([]);
  desabilitado = input<boolean>(false);
  somenteLeitura = input<boolean>(false);
  semDias = input<boolean>(false);
  textoVazio = input<string>('Nenhuma faixa de horário.');

  readonly erro = computed(() => validarFaixas(this.faixas().filter(faixa => !faixaEmBranco(faixa))));

  resumo(faixa: FaixaHorario): string {
    return this.semDias() ? resumoHorario(faixa.horaInicio, faixa.horaFim) : resumoFaixa(faixa);
  }

  completa(faixa: FaixaHorario): boolean {
    return faixa.diasSemana !== 0 && !!faixa.horaInicio && !!faixa.horaFim;
  }

  adicionar(): void {
    if (this.desabilitado()) return;
    const diasIniciais = this.semDias() ? TODOS_OS_DIAS : 0;
    this.faixas.update(lista => [...lista, { diasSemana: diasIniciais, horaInicio: '', horaFim: '' }]);
  }

  remover(indice: number): void {
    if (this.desabilitado()) return;
    this.faixas.update(lista => lista.filter((_, i) => i !== indice));
  }

  aoMudarDias(indice: number, mascara: number): void {
    const atual = this.faixas()[indice];
    if (!atual) return;
    let alterada: FaixaHorario = { ...atual, diasSemana: mascara };
    if (!atual.horaInicio && !atual.horaFim) {
      const daLoja = horarioDaLojaParaDias(this.referencia(), mascara);
      if (daLoja) alterada = { ...alterada, ...daLoja };
    }
    this.substituir(indice, alterada);
  }

  aoMudarHora(indice: number, campo: 'horaInicio' | 'horaFim', evento: Event): void {
    const atual = this.faixas()[indice];
    if (!atual) return;
    this.substituir(indice, { ...atual, [campo]: (evento.target as HTMLInputElement).value });
  }

  private substituir(indice: number, faixa: FaixaHorario): void {
    this.faixas.update(lista => lista.map((item, i) => (i === indice ? faixa : item)));
  }
}
