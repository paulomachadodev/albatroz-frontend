import { Component, OnChanges, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../../core/auth/auth.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { ToggleComponent } from '../../../../../shared/components/toggle/toggle.component';
import { Serie } from '../../../series/models/serie.model';
import { SeriesService } from '../../../series/services/series.service';
import { chaveDeSerie } from '../../utils/chave-de-serie';

const MAXIMO_DE_SERIES_POR_ESCOLA = 100;

@Component({
  selector: 'app-series-da-escola',
  standalone: true,
  imports: [FormsModule, BtnIconeComponent, ToggleComponent],
  templateUrl: './series-da-escola.component.html',
  host: { class: 'block' }
})
export class SeriesDaEscolaComponent implements OnChanges {
  private readonly seriesService = inject(SeriesService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly auth = inject(AuthService);

  idEscola = input.required<number>();

  series = signal<Serie[]>([]);
  carregando = signal(false);
  salvando = signal(false);
  idEmEdicao = signal<number | null>(null);
  novoNome = '';
  nomeEmEdicao = '';

  readonly podeCriar = this.auth.temPermissao('cadastros:criar');
  readonly podeEditar = this.auth.temPermissao('cadastros:editar');
  readonly podeExcluir = this.auth.temPermissao('cadastros:excluir');

  ngOnChanges() {
    this.series.set([]);
    this.novoNome = '';
    this.idEmEdicao.set(null);
    this.carregar();
  }

  private carregar() {
    const idEscola = this.idEscola();
    this.carregando.set(true);
    this.seriesService.listar(1, MAXIMO_DE_SERIES_POR_ESCOLA, { escolaId: idEscola, ordenarPor: 'nome', direcao: 'asc' }).subscribe({
      next: res => {
        if (idEscola !== this.idEscola()) return;
        this.series.set(res.dados?.dados ?? []);
        this.carregando.set(false);
      },
      error: err => {
        this.carregando.set(false);
        this.toast.erroServidor(err, 'Não foi possível carregar as séries.');
      }
    });
  }

  async incluir() {
    const nome = this.novoNome.trim();
    if (!nome || this.salvando()) return;
    if (!await this.confirmarNomeParecido(nome)) return;

    this.salvando.set(true);
    this.seriesService.criar({ escolaId: this.idEscola(), nome }).subscribe({
      next: () => {
        this.novoNome = '';
        this.concluir('Série incluída.');
      },
      error: err => this.falhar(err, 'Não foi possível incluir a série.')
    });
  }

  iniciarEdicao(serie: Serie) {
    this.idEmEdicao.set(serie.id);
    this.nomeEmEdicao = serie.nome;
  }

  cancelarEdicao() {
    this.idEmEdicao.set(null);
  }

  async renomear(serie: Serie) {
    const nome = this.nomeEmEdicao.trim();
    if (!nome || this.salvando()) return;
    if (nome === serie.nome) {
      this.cancelarEdicao();
      return;
    }
    if (!await this.confirmarNomeParecido(nome, serie.id)) return;
    if (serie.totalListas > 0 && !await this.confirm.confirmar(
      `Renomear "${serie.nome}"?`,
      `${serie.totalListas} lista(s) usam esta série e passam a mostrar "${nome}".`,
      { textoConfirmar: 'Renomear' })) return;

    this.salvando.set(true);
    this.seriesService.atualizar(serie.id, { nome }).subscribe({
      next: () => {
        this.cancelarEdicao();
        this.concluir('Série renomeada.');
      },
      error: err => this.falhar(err, 'Não foi possível renomear a série.')
    });
  }

  alternarAtivo(serie: Serie, ativo: boolean) {
    if (this.salvando()) return;
    this.salvando.set(true);
    this.seriesService.atualizar(serie.id, { ativo }).subscribe({
      next: () => this.concluir(ativo ? 'Série ativada.' : 'Série inativada.'),
      error: err => this.falhar(err, 'Não foi possível alterar a série.')
    });
  }

  async excluir(serie: Serie) {
    if (!await this.confirm.confirmar(
      `Excluir a série "${serie.nome}"?`, 'Essa ação não pode ser desfeita.', { textoConfirmar: 'Excluir série' })) return;

    this.salvando.set(true);
    this.seriesService.excluir(serie.id).subscribe({
      next: () => this.concluir('Série excluída.'),
      error: err => this.falhar(err, 'Não foi possível excluir a série.')
    });
  }

  private async confirmarNomeParecido(nome: string, idIgnorado?: number): Promise<boolean> {
    const chave = chaveDeSerie(nome);
    const parecida = this.series().find(s => s.ativo && s.id !== idIgnorado && chaveDeSerie(s.nome) === chave);
    if (!parecida) return true;

    return this.confirm.confirmar(
      'Já existe uma série parecida',
      `Esta escola já tem "${parecida.nome}". Quer mesmo salvar "${nome}" como outra série?`,
      { textoConfirmar: 'Salvar mesmo assim' });
  }

  private concluir(mensagem: string) {
    this.salvando.set(false);
    this.toast.sucesso(mensagem);
    this.carregar();
  }

  private falhar(erro: unknown, mensagem: string) {
    this.salvando.set(false);
    this.toast.erroServidor(erro, mensagem);
  }
}
