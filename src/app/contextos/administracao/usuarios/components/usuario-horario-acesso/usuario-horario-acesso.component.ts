import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { EditorFaixasHorarioComponent } from '../../../../../shared/components/editor-faixas-horario/editor-faixas-horario.component';
import { ExcecoesHorarioComponent } from '../../../../../shared/components/excecoes-horario/excecoes-horario.component';
import { ExcecaoHorario, ExcecaoHorarioRequisicao, FaixaHorario } from '../../../../../shared/models/horario-acesso.model';
import { faixasIguais, normalizarHora, resumoPeriodo, validarFaixas } from '../../../../../shared/utils/horario-acesso.util';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { HorarioFuncionamentoService } from '../../../configuracoes/services/horario-funcionamento.service';
import { HorarioAcessoUsuario } from '../../models/horario-acesso-usuario.model';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-usuario-horario-acesso',
  standalone: true,
  imports: [FormsModule, RouterLink, ToggleSwitchModule, EditorFaixasHorarioComponent, ExcecoesHorarioComponent],
  templateUrl: './usuario-horario-acesso.component.html',
  host: { class: 'block' }
})
export class UsuarioHorarioAcessoComponent {
  usuarioId = input<number | null>(null);

  private readonly usuarios = inject(UsuariosService);
  private readonly loja = inject(HorarioFuncionamentoService);
  private readonly toast = inject(ToastService);
  private readonly confirmacao = inject(ConfirmService);

  private readonly blocoExcecoes = viewChild(ExcecoesHorarioComponent);

  readonly togglePt = PT_TOGGLE;

  carregando = signal(false);
  restringir = signal(false);
  segueLoja = signal(true);
  faixasProprias = signal<FaixaHorario[]>([]);
  lojaFaixas = signal<FaixaHorario[] | null>(null);
  excecoes = signal<ExcecaoHorario[]>([]);
  restringirSalvo = signal(false);
  salvandoExcecao = signal(false);
  liberando = signal(false);
  liberarAte = '';

  private readonly estadoSalvo = signal({ restringir: false, segueLoja: true, faixas: [] as FaixaHorario[] });

  readonly lojaTemFaixas = computed(() => {
    const faixas = this.lojaFaixas();
    return faixas === null || faixas.length > 0;
  });
  readonly bloqueado = computed(() => !this.lojaTemFaixas() && !this.restringir());
  readonly alterado = computed(() => {
    const salvo = this.estadoSalvo();
    return this.restringir() !== salvo.restringir
      || this.segueLoja() !== salvo.segueLoja
      || (!this.segueLoja() && !faixasIguais(this.faixasProprias(), salvo.faixas));
  });

  constructor() {
    effect(() => {
      const id = this.usuarioId();
      if (id !== null) untracked(() => this.carregar(id));
    });
  }

  alterarRestricao(valor: boolean): void {
    this.restringir.set(valor);
  }

  personalizar(): void {
    this.faixasProprias.set((this.lojaFaixas() ?? []).map(faixa => ({ ...faixa })));
    this.segueLoja.set(false);
  }

  voltarALoja(): void {
    this.segueLoja.set(true);
  }

  validar(): string | null {
    if (!this.restringir()) return null;
    if (this.segueLoja()) {
      return this.lojaTemFaixas() ? null : 'Cadastre o horário de funcionamento da loja antes de restringir o acesso.';
    }
    if (this.faixasProprias().length === 0) return 'Adicione ao menos uma faixa de horário.';
    return validarFaixas(this.faixasProprias());
  }

  salvar(): Observable<void> {
    const id = this.usuarioId();
    if (id === null || !this.alterado()) return of(undefined);
    return this.usuarios.salvarHorarioAcesso(id, {
      restringir: this.restringir(),
      segueHorarioLoja: this.segueLoja(),
      faixas: this.segueLoja() ? [] : this.faixasProprias()
    }).pipe(
      tap(res => { if (res.dados) this.aplicar(res.dados); }),
      map(() => undefined)
    );
  }

  criarExcecao(requisicao: ExcecaoHorarioRequisicao): void {
    const id = this.usuarioId();
    if (id === null) return;
    this.salvandoExcecao.set(true);
    this.usuarios.criarExcecaoHorario(id, requisicao).subscribe({
      next: res => {
        this.salvandoExcecao.set(false);
        if (res.dados) this.excecoes.update(lista => this.ordenar([...lista, res.dados!]));
        this.blocoExcecoes()?.fecharModal();
        this.toast.sucesso('Liberação pontual salva.');
      },
      error: err => {
        this.salvandoExcecao.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar a liberação pontual.');
      }
    });
  }

  atualizarExcecao(evento: { id: number; requisicao: ExcecaoHorarioRequisicao }): void {
    const id = this.usuarioId();
    if (id === null) return;
    this.salvandoExcecao.set(true);
    this.usuarios.atualizarExcecaoHorario(id, evento.id, evento.requisicao).subscribe({
      next: res => {
        this.salvandoExcecao.set(false);
        if (res.dados) this.excecoes.update(lista => this.ordenar(lista.map(item => (item.id === evento.id ? res.dados! : item))));
        this.blocoExcecoes()?.fecharModal();
        this.toast.sucesso('Liberação pontual atualizada.');
      },
      error: err => {
        this.salvandoExcecao.set(false);
        this.toast.erroServidor(err, 'Não foi possível atualizar a liberação pontual.');
      }
    });
  }

  async apagarExcecao(item: ExcecaoHorario): Promise<void> {
    const id = this.usuarioId();
    if (id === null) return;
    const confirmado = await this.confirmacao.confirmar(
      `Apagar a liberação de ${resumoPeriodo(item.dataInicio, item.dataFim)}?`,
      'Nesses dias volta a valer o horário normal do usuário.',
      { textoConfirmar: 'Apagar' }
    );
    if (!confirmado) return;
    this.usuarios.apagarExcecaoHorario(id, item.id).subscribe({
      next: () => {
        this.excecoes.update(lista => lista.filter(outra => outra.id !== item.id));
        this.toast.sucesso('Liberação apagada.');
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível apagar a liberação.')
    });
  }

  liberarHoje(): void {
    const id = this.usuarioId();
    if (id === null || !this.liberarAte) return;
    this.liberando.set(true);
    this.usuarios.liberarHoje(id, this.liberarAte).subscribe({
      next: res => {
        this.liberando.set(false);
        if (res.dados) this.excecoes.update(lista => this.ordenar([...lista, res.dados!]));
        this.toast.sucesso(`Liberado hoje até ${this.liberarAte}.`);
        this.liberarAte = '';
      },
      error: err => {
        this.liberando.set(false);
        this.toast.erroServidor(err, 'Não foi possível liberar o acesso de hoje.');
      }
    });
  }

  private carregar(id: number): void {
    this.carregando.set(true);
    forkJoin({
      usuario: this.usuarios.obterHorarioAcesso(id),
      loja: this.loja.obter().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ usuario, loja }) => {
        this.lojaFaixas.set(loja?.dados ? this.normalizar(loja.dados.faixas ?? []) : null);
        if (usuario.dados) this.aplicar(usuario.dados);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar o horário de acesso.');
        this.carregando.set(false);
      }
    });
  }

  private aplicar(dados: HorarioAcessoUsuario): void {
    const proprias = this.normalizar(dados.faixas ?? []);
    this.restringir.set(dados.restringir);
    this.segueLoja.set(dados.segueHorarioLoja);
    this.faixasProprias.set(proprias);
    this.excecoes.set(this.ordenar(dados.excecoes ?? []));
    this.restringirSalvo.set(dados.restringir);
    this.estadoSalvo.set({ restringir: dados.restringir, segueLoja: dados.segueHorarioLoja, faixas: proprias });
    if (dados.segueHorarioLoja && this.lojaFaixas() === null && dados.faixasEfetivas?.length) {
      this.lojaFaixas.set(this.normalizar(dados.faixasEfetivas));
    }
  }

  private normalizar(faixas: FaixaHorario[]): FaixaHorario[] {
    return faixas.map(faixa => ({ ...faixa, horaInicio: normalizarHora(faixa.horaInicio), horaFim: normalizarHora(faixa.horaFim) }));
  }

  private ordenar(lista: ExcecaoHorario[]): ExcecaoHorario[] {
    return [...lista].sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
  }
}
