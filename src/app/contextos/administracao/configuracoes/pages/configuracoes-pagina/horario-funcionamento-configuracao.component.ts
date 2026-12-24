import { Component, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SelectModule } from 'primeng/select';
import { takeUntil } from 'rxjs';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { EditorFaixasHorarioComponent } from '../../../../../shared/components/editor-faixas-horario/editor-faixas-horario.component';
import { ExcecoesHorarioComponent } from '../../../../../shared/components/excecoes-horario/excecoes-horario.component';
import { ExcecaoHorario, ExcecaoHorarioRequisicao, FaixaHorario } from '../../../../../shared/models/horario-acesso.model';
import { normalizarHora, resumoPeriodo, validarFaixas } from '../../../../../shared/utils/horario-acesso.util';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { FUSOS_HORARIOS_BRASIL, HorarioFuncionamento } from '../../models/horario-funcionamento.model';
import { HorarioFuncionamentoService } from '../../services/horario-funcionamento.service';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';

@Component({
  selector: 'app-configuracao-horario-funcionamento',
  standalone: true,
  imports: [BarraSalvarComponent, FormsModule, SelectModule, BreadcrumbComponent, CabecalhoConfiguracaoComponent, EditorFaixasHorarioComponent, ExcecoesHorarioComponent],
  templateUrl: './horario-funcionamento-configuracao.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class HorarioFuncionamentoConfiguracaoComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly servico = inject(HorarioFuncionamentoService);
  private readonly toast = inject(ToastService);
  private readonly confirmarExclusao = inject(ConfirmService);
  private readonly excecoes = viewChild(ExcecoesHorarioComponent);

  readonly fusos = FUSOS_HORARIOS_BRASIL;
  readonly selectPt = PERFIL_SELECT_PT;

  carregando = signal(true);
  salvando = signal(false);
  salvandoDiaEspecial = signal(false);
  fuso = signal('America/Sao_Paulo');
  faixas = signal<FaixaHorario[]>([]);
  diasEspeciais = signal<ExcecaoHorario[]>([]);
  usuariosQueSeguem = signal(0);
  private instantaneo = '';

  constructor() {
    super();
    effect(() => {
      const atual = this.instantaneoDe(this.fuso(), this.faixas());
      this.alterado.set(!this.carregando() && this.podeEditar() && atual !== this.instantaneo);
    });
  }

  override registrarAlteracao(): void {
    return;
  }

  ngOnInit(): void {
    this.carregar();
  }

  protected override recarregarDados(): void | Promise<void> { return this.carregar(); }
  carregar(): void {
    this.carregando.set(true);
    this.servico.obter().pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        if (res.dados) this.aplicar(res.dados);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar o horário de funcionamento.');
        this.carregando.set(false);
      }
    });
  }

  salvar(): void {
    const erro = validarFaixas(this.faixas());
    if (erro) {
      this.toast.erro(erro);
      return;
    }
    if (this.faixas().length === 0 && this.usuariosQueSeguem() > 0) {
      this.toast.erro('Não é possível apagar todas as faixas.', `${this.textoUsuarios(this.usuariosQueSeguem())} seguem este horário.`);
      return;
    }
    this.salvando.set(true);
    this.servico.salvar({ fusoHorario: this.fuso(), faixas: this.faixas() }).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.salvando.set(false);
        if (res.dados) this.aplicar(res.dados);
        this.toast.sucesso('Horário de funcionamento salvo.');
        this.marcarSalvo();
      },
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar o horário de funcionamento.');
      }
    });
  }

  criarDiaEspecial(requisicao: ExcecaoHorarioRequisicao): void {
    this.salvandoDiaEspecial.set(true);
    this.servico.criarDiaEspecial(requisicao).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.salvandoDiaEspecial.set(false);
        if (res.dados) this.diasEspeciais.update(lista => this.ordenarPorData([...lista, res.dados!]));
        this.excecoes()?.fecharModal();
        this.toast.sucesso('Dia especial salvo.');
      },
      error: err => {
        this.salvandoDiaEspecial.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar o dia especial.');
      }
    });
  }

  atualizarDiaEspecial(evento: { id: number; requisicao: ExcecaoHorarioRequisicao }): void {
    this.salvandoDiaEspecial.set(true);
    this.servico.atualizarDiaEspecial(evento.id, evento.requisicao).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.salvandoDiaEspecial.set(false);
        if (res.dados) this.diasEspeciais.update(lista => this.ordenarPorData(lista.map(item => (item.id === evento.id ? res.dados! : item))));
        this.excecoes()?.fecharModal();
        this.toast.sucesso('Dia especial atualizado.');
      },
      error: err => {
        this.salvandoDiaEspecial.set(false);
        this.toast.erroServidor(err, 'Não foi possível atualizar o dia especial.');
      }
    });
  }

  async apagarDiaEspecial(item: ExcecaoHorario): Promise<void> {
    const confirmado = await this.confirmarExclusao.confirmar(
      `Apagar o dia especial de ${resumoPeriodo(item.dataInicio, item.dataFim)}?`,
      'Nesses dias vale o horário de funcionamento normal.',
      { textoConfirmar: 'Apagar' }
    );
    if (!confirmado) return;
    this.servico.apagarDiaEspecial(item.id).pipe(takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.diasEspeciais.update(lista => lista.filter(outro => outro.id !== item.id));
        this.toast.sucesso('Dia especial apagado.');
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível apagar o dia especial.')
    });
  }

  textoUsuarios(quantidade: number): string {
    return quantidade === 1 ? '1 usuário segue' : `${quantidade} usuários seguem`;
  }

  private aplicar(dados: HorarioFuncionamento): void {
    const faixas = (dados.faixas ?? []).map(faixa => ({ ...faixa, horaInicio: normalizarHora(faixa.horaInicio), horaFim: normalizarHora(faixa.horaFim) }));
    this.fuso.set(dados.fusoHorario || 'America/Sao_Paulo');
    this.faixas.set(faixas);
    this.diasEspeciais.set(this.ordenarPorData(dados.diasEspeciais ?? []));
    this.usuariosQueSeguem.set(dados.usuariosQueSeguem ?? 0);
    this.instantaneo = this.instantaneoDe(this.fuso(), faixas);
  }

  private ordenarPorData(lista: ExcecaoHorario[]): ExcecaoHorario[] {
    return [...lista].sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
  }

  private instantaneoDe(fuso: string, faixas: FaixaHorario[]): string {
    return JSON.stringify([fuso, faixas.map(f => [f.diasSemana, f.horaInicio, f.horaFim])]);
  }
}
