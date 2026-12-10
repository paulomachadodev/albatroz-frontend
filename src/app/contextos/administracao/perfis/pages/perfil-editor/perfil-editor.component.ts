import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { PerfisService } from '../../services/perfis.service';
import { Perfil, Permissao } from '../../models/perfil.model';
import { Resultado } from '../../../../../core/models';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from '../../../configuracoes/pages/configuracoes-pagina/configuracao-formulario.base';

export interface LinhaPermissao {
  rotulo: string;
  permissoes: Permissao[];
}

export interface GrupoPermissao {
  nome: string;
  linhas: LinhaPermissao[];
}

const ROTULOS_ACAO: Record<string, string> = {
  ler: 'Ver', criar: 'Criar', editar: 'Editar', excluir: 'Excluir', aprovar: 'Aprovar',
  cancelar: 'Cancelar', exportar: 'Exportar', bloquear: 'Bloquear', administrar: 'Administrar'
};

export function agruparPermissoes(permissoes: Permissao[]): GrupoPermissao[] {
  const grupos = new Map<string, Map<string, Permissao[]>>();
  for (const permissao of permissoes) {
    const nomeGrupo = permissao.grupo ?? 'Outros';
    const rotulo = permissao.rotulo ?? permissao.recurso;
    const linhas = grupos.get(nomeGrupo) ?? new Map<string, Permissao[]>();
    linhas.set(rotulo, [...(linhas.get(rotulo) ?? []), permissao]);
    grupos.set(nomeGrupo, linhas);
  }
  return Array.from(grupos, ([nome, linhas]) => ({
    nome,
    linhas: Array.from(linhas, ([rotulo, itens]) => ({ rotulo, permissoes: itens }))
  }));
}

@Component({
  selector: 'app-perfil-editor',
  standalone: true,
  imports: [BarraSalvarComponent, FormsModule, SelectModule, ToggleSwitchModule, BreadcrumbComponent, CabecalhoConfiguracaoComponent],
  templateUrl: './perfil-editor.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class PerfilEditorComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(PerfisService);
  private readonly toast = inject(ToastService);
  private readonly rota = inject(ActivatedRoute);
  private readonly navegacao = inject(Router);

  readonly idPerfil = this.rota.snapshot.paramMap.has('id') ? Number(this.rota.snapshot.paramMap.get('id')) : null;
  readonly novo = this.idPerfil === null;
  protected override permissaoEdicao = this.novo ? 'perfis:criar' : 'perfis:editar';

  readonly togglePt = PT_TOGGLE;
  readonly selectPt = PERFIL_SELECT_PT;

  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly perfil = signal<Perfil | null>(null);
  readonly perfis = signal<Perfil[]>([]);
  readonly catalogo = signal<Permissao[]>([]);
  readonly selecionadas = signal<ReadonlySet<number>>(new Set());
  readonly grupos = computed(() => agruparPermissoes(this.catalogo()));
  readonly opcoesOrigem = computed(() => [
    { id: null as number | null, nome: 'Nenhum (perfil sem permissões)' },
    ...this.perfis().map(perfil => ({ id: perfil.id as number | null, nome: perfil.nome }))
  ]);

  nome = '';
  descricao = '';
  idPerfilOrigem: number | null = null;

  protected override recarregarDados(): void {
    this.ngOnInit();
  }

  ngOnInit(): void {
    const permissoes: Observable<Resultado<Permissao[]>> = this.novo ? of({ sucesso: true, dados: [] }) : this.service.listarPermissoes();
    forkJoin([this.service.listar(), permissoes]).subscribe({
      next: ([perfis, catalogo]) => {
        this.perfis.set(perfis.dados ?? []);
        this.catalogo.set(catalogo.dados ?? []);
        const atual = this.perfis().find(perfil => perfil.id === this.idPerfil) ?? null;
        this.perfil.set(atual);
        this.nome = atual?.nome ?? '';
        this.descricao = atual?.descricao ?? '';
        this.selecionadas.set(new Set(atual?.permissoes.map(permissao => permissao.id) ?? []));
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar o perfil.');
        this.carregando.set(false);
      }
    });
  }

  rotuloAcao(acao: string): string {
    return ROTULOS_ACAO[acao] ?? acao;
  }

  marcada(permissao: Permissao): boolean {
    return this.selecionadas().has(permissao.id);
  }

  linhaMarcada(linha: LinhaPermissao): boolean {
    return linha.permissoes.every(permissao => this.marcada(permissao));
  }

  grupoMarcado(grupo: GrupoPermissao): boolean {
    return grupo.linhas.every(linha => this.linhaMarcada(linha));
  }

  somenteVisualizacao(grupo: GrupoPermissao): boolean {
    return grupo.linhas.every(linha => linha.permissoes.length === 1 && linha.permissoes[0].acao === 'ler');
  }

  alternarPermissao(linha: LinhaPermissao, permissao: Permissao, marcar: boolean): void {
    const ler = marcar && permissao.acao !== 'ler' ? linha.permissoes.find(item => item.acao === 'ler') : undefined;
    this.aplicar(ler ? [permissao, ler] : [permissao], marcar);
  }

  alternarLinha(linha: LinhaPermissao, marcar: boolean): void {
    this.aplicar(linha.permissoes, marcar);
  }

  alternarGrupo(grupo: GrupoPermissao, marcar: boolean): void {
    this.aplicar(grupo.linhas.flatMap(linha => linha.permissoes), marcar);
  }

  private aplicar(permissoes: Permissao[], marcar: boolean): void {
    if (!this.podeEditar()) return;
    const selecionadas = new Set(this.selecionadas());
    for (const permissao of permissoes) {
      if (marcar) selecionadas.add(permissao.id);
      else selecionadas.delete(permissao.id);
    }
    this.selecionadas.set(selecionadas);
    this.registrarAlteracao();
  }

  salvar(): void {
    if (!this.podeEditar() || this.salvando()) return;
    const nome = this.nome.trim();
    if (!nome) {
      this.toast.erro('Nome do perfil é obrigatório.');
      return;
    }

    this.salvando.set(true);
    const dados = { nome, descricao: this.descricao.trim() || undefined };
    if (this.idPerfil === null) this.criar(dados);
    else this.atualizar(this.idPerfil, dados);
  }

  private criar(dados: { nome: string; descricao?: string }): void {
    this.service.criar({ ...dados, idPerfilOrigem: this.idPerfilOrigem ?? undefined }).subscribe({
      next: resposta => {
        this.salvando.set(false);
        this.marcarSalvo();
        this.toast.sucesso('Perfil criado.');
        void this.navegacao.navigate(['/perfis', resposta.dados!.id]);
      },
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível criar o perfil.');
      }
    });
  }

  private atualizar(id: number, dados: { nome: string; descricao?: string }): void {
    this.service.atualizar(id, dados).pipe(
      switchMap(() => this.service.atribuirPermissoes(id, { permissaoIds: Array.from(this.selecionadas()) }))
    ).subscribe({
      next: () => {
        this.salvando.set(false);
        this.marcarSalvo();
        this.perfil.update(perfil => perfil && { ...perfil, ...dados });
        this.toast.sucesso('Perfil atualizado.');
      },
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar o perfil.');
      }
    });
  }
}
