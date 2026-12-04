import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastService } from '../../../core/feedback/toast.service';
import { ExcecaoHorario, ExcecaoHorarioRequisicao, FaixaHorario } from '../../models/horario-acesso.model';
import { dataCalendarioLocal } from '../../utils/data-local.util';
import { resumoFaixasExcecao, resumoPeriodo, validarFaixasExcecao } from '../../utils/horario-acesso.util';
import { PT_TOGGLE } from '../../utils/pt-toggle';
import { BtnIconeComponent } from '../btn-icone/btn-icone.component';
import { EditorFaixasHorarioComponent } from '../editor-faixas-horario/editor-faixas-horario.component';
import { ListagemPaginadaComponent } from '../listagem-paginada/listagem-paginada.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-excecoes-horario',
  standalone: true,
  imports: [FormsModule, ToggleSwitchModule, ListagemPaginadaComponent, BtnIconeComponent, ModalComponent, EditorFaixasHorarioComponent],
  templateUrl: './excecoes-horario.component.html',
  host: { class: 'block' }
})
export class ExcecoesHorarioComponent {
  titulo = input.required<string>();
  rotuloAdicionar = input<string>('Adicionar');
  tituloModal = input<string>('Nova data');
  tituloVazio = input<string>('Nada programado.');
  itens = input<ExcecaoHorario[]>([]);
  carregando = input<boolean>(false);
  desabilitado = input<boolean>(false);
  salvando = input<boolean>(false);
  compacto = input<boolean>(false);

  criar = output<ExcecaoHorarioRequisicao>();
  apagar = output<ExcecaoHorario>();

  readonly togglePt = PT_TOGGLE;
  readonly resumoPeriodo = resumoPeriodo;
  readonly resumoFaixas = resumoFaixasExcecao;

  modalAberto = signal(false);
  dataInicio = '';
  dataFim = '';
  fechado = signal(false);
  faixas = signal<FaixaHorario[]>([]);
  motivo = '';

  constructor(private toast: ToastService) {}

  abrirModal(): void {
    const hoje = dataCalendarioLocal();
    this.dataInicio = hoje;
    this.dataFim = hoje;
    this.fechado.set(false);
    this.faixas.set([{ diasSemana: 127, horaInicio: '', horaFim: '' }]);
    this.motivo = '';
    this.modalAberto.set(true);
  }

  fecharModal(): void {
    this.modalAberto.set(false);
  }

  confirmar(): void {
    if (!this.dataInicio || !this.dataFim) {
      this.toast.erro('Informe a data inicial e a final.');
      return;
    }
    if (this.dataFim < this.dataInicio) {
      this.toast.erro('A data final não pode ser antes da inicial.');
      return;
    }
    const faixas = this.fechado() ? [] : this.faixas().map(faixa => ({ horaInicio: faixa.horaInicio, horaFim: faixa.horaFim }));
    if (!this.fechado()) {
      const erro = validarFaixasExcecao(faixas);
      if (erro) {
        this.toast.erro(erro);
        return;
      }
    }
    this.criar.emit({
      dataInicio: this.dataInicio,
      dataFim: this.dataFim,
      fechado: this.fechado(),
      faixas,
      motivo: this.motivo.trim() || null
    });
  }
}
