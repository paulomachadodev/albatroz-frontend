import { Component, OnInit, signal, computed, inject, viewChild } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { PT_SELECT_FILTRO } from '../../../../../shared/utils/pt-select-filtro';
import { VendedoresService } from '../../../configuracoes/services/vendedores.service';
import { UsuarioFiltro, VinculoUsuarioVendedor } from '../../dtos/usuario.dto';
import { UsuariosService } from '../../services/usuarios.service';
import { PerfisService } from '../../../perfis/services/perfis.service';
import { Usuario } from '../../models/usuario.model';
import { Perfil } from '../../../perfis/models/perfil.model';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { AuthService } from '../../../../../core/auth/auth.service';
import { UsuarioHorarioAcessoComponent } from '../../components/usuario-horario-acesso/usuario-horario-acesso.component';
import { ListagemPaginadaComponent } from '../../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { AvatarComponent } from '../../../../../shared/components/avatar/avatar.component';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { DrawerComponent } from '../../../../../shared/components/drawer/drawer.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { Ordenacao, ThOrdenavelComponent } from '../../../../../shared/components/th-ordenavel/th-ordenavel.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { RecorteFotoComponent } from '../../../../../shared/components/recorte-foto/recorte-foto.component';

type ModoDrawer = 'criar' | 'editar';

@Component({
  selector: 'app-usuarios-lista',
  standalone: true,
  imports: [FormsModule, SelectModule, ListagemPaginadaComponent, AvatarComponent, BtnIconeComponent, DrawerComponent, PageHeaderComponent, ThOrdenavelComponent, BreadcrumbComponent, UsuarioHorarioAcessoComponent, RecorteFotoComponent],
  templateUrl: './usuarios-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class UsuariosListaComponent implements OnInit {
  carregando = signal(true);
  itens = signal<Usuario[]>([]);
  totalRegistros = signal(0);
  paginaAtual = signal(1);
  totalPaginas = signal(1);
  tamanhoPagina = signal(10);
  perfisDisponiveis = signal<Perfil[]>([]);
  ordenacaoAtual = signal<Ordenacao | null>(null);

  filtroBusca = '';
  filtroSituacao: number | undefined = undefined;
  filtroPerfilId: number | undefined = undefined;

  readonly situacoes = [
    { valor: 1, rotulo: 'Ativo' },
    { valor: 2, rotulo: 'Inativo' },
    { valor: 3, rotulo: 'Bloqueado' },
    { valor: 4, rotulo: 'Pendente' }
  ];

  drawerAberto = signal(false);
  modoDrawer = signal<ModoDrawer>('criar');
  usuarioEmEdicao = signal<Usuario | null>(null);
  salvando = signal(false);
  enviandoFoto = signal(false);
  arrastandoFoto = signal(false);
  fotoAtual = signal<string | null>(null);
  fotoParaRecorte = signal<File | null>(null);
  fotoPendente = signal<File | null>(null);
  previaFotoPendente = signal<string | null>(null);
  fotoExibida = computed(() => this.previaFotoPendente() ?? this.fotoAtual());

  private static readonly TIPOS_FOTO = ['image/png', 'image/jpeg', 'image/webp'];
  private static readonly TAMANHO_MAXIMO_FOTO = 15 * 1024 * 1024;

  nome = '';
  email = '';
  perfilIdsSelecionados = new Set<number>();
  idVendedor = 0;
  vendedores = signal<{ id: number; nome: string }[]>([]);
  vinculos = signal<VinculoUsuarioVendedor[]>([]);
  readonly ptSelectFiltro = PT_SELECT_FILTRO;
  private readonly auth = inject(AuthService);
  private readonly blocoHorario = viewChild(UsuarioHorarioAcessoComponent);
  readonly podeAdministrarHorario = computed(() => this.auth.temPermissao('usuarios:administrar'));

  constructor(
    private usuariosService: UsuariosService,
    private perfisService: PerfisService,
    private vendedoresService: VendedoresService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.carregar();
    this.carregarVendedores();
    this.perfisService.listar().subscribe({
      next: res => this.perfisDisponiveis.set(res.dados ?? [])
    });
  }

  carregar(pagina = 1) {
    this.carregando.set(true);
    const filtro: UsuarioFiltro = {
      busca: this.filtroBusca.trim() || undefined,
      situacao: this.filtroSituacao,
      perfilId: this.filtroPerfilId
    };
    this.usuariosService.listar(
      pagina, this.tamanhoPagina(), filtro,
      this.ordenacaoAtual()?.campo, this.ordenacaoAtual()?.direcao
    ).subscribe({
      next: res => {
        this.itens.set(res.dados?.dados ?? []);
        this.totalRegistros.set(res.dados?.totalRegistros ?? 0);
        this.paginaAtual.set(res.dados?.paginaAtual ?? 1);
        this.totalPaginas.set(res.dados?.totalPaginas ?? 1);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar os usuários.');
        this.carregando.set(false);
      }
    });
  }

  aplicarFiltros() {
    this.carregar(1);
  }

  limparFiltros() {
    this.filtroBusca = '';
    this.filtroSituacao = undefined;
    this.filtroPerfilId = undefined;
    this.ordenacaoAtual.set(null);
    this.carregar(1);
  }

  aoMudarPagina(pagina: number) {
    this.carregar(pagina);
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  private carregarVendedores() {
    this.vendedoresService.listar().subscribe({
      next: res => this.vendedores.set([
        { id: 0, nome: 'Não é vendedor' },
        ...(res.dados ?? [])
          .filter(v => v.nome !== 'Nenhum Vendedor')
          .map(v => ({ id: v.id, nome: v.nome }))
      ]),
      error: err => this.toast.erroServidor(err, 'Não foi possível carregar os vendedores.')
    });
    this.carregarVinculos();
  }

  private carregarVinculos() {
    this.usuariosService.listarVinculosComVendedor().subscribe({
      next: res => this.vinculos.set(res.dados ?? []),
      error: err => this.toast.erroServidor(err, 'Não foi possível carregar os vínculos com vendedores.')
    });
  }

  private vendedorDoUsuario(idUsuario: number): number {
    return this.vinculos().find(v => v.idUsuario === idUsuario)?.idVendedor ?? 0;
  }

  aoOrdenar(ordenacao: Ordenacao) {
    this.ordenacaoAtual.set(ordenacao);
    this.carregar(1);
  }

  abrirCriar() {
    this.modoDrawer.set('criar');
    this.usuarioEmEdicao.set(null);
    this.limparFotoPendente();
    this.fotoAtual.set(null);
    this.nome = '';
    this.email = '';
    this.perfilIdsSelecionados = new Set();
    this.idVendedor = 0;
    this.drawerAberto.set(true);
  }

  abrirEditar(usuario: Usuario) {
    this.modoDrawer.set('editar');
    this.usuarioEmEdicao.set(usuario);
    this.limparFotoPendente();
    this.fotoAtual.set(usuario.fotoUrl ?? null);
    this.nome = usuario.nome;
    this.email = usuario.email;
    this.idVendedor = this.vendedorDoUsuario(usuario.id);
    this.perfilIdsSelecionados = new Set(
      this.perfisDisponiveis().filter(p => usuario.perfis.includes(p.nome)).map(p => p.id)
    );
    this.drawerAberto.set(true);
  }

  fecharDrawer() {
    if (this.fotoParaRecorte()) {
      this.cancelarRecorte();
      return;
    }
    this.limparFotoPendente();
    this.drawerAberto.set(false);
  }

  aoSelecionarFoto(evento: Event) {
    const entrada = evento.target as HTMLInputElement;
    const arquivo = entrada.files?.[0];
    entrada.value = '';
    if (arquivo) this.definirFoto(arquivo);
  }

  aoArrastarSobreFoto(evento: DragEvent) {
    evento.preventDefault();
    this.arrastandoFoto.set(true);
  }

  aoSairDoArrasteFoto() {
    this.arrastandoFoto.set(false);
  }

  aoSoltarFoto(evento: DragEvent) {
    evento.preventDefault();
    this.arrastandoFoto.set(false);
    const arquivo = evento.dataTransfer?.files?.[0];
    if (arquivo) this.definirFoto(arquivo);
  }

  removerFotoPendente() {
    this.limparFotoPendente();
  }

  private definirFoto(arquivo: File) {
    if (!UsuariosListaComponent.TIPOS_FOTO.includes(arquivo.type)) {
      this.toast.erro('A foto deve ser PNG, JPEG ou WebP.');
      return;
    }
    if (arquivo.size > UsuariosListaComponent.TAMANHO_MAXIMO_FOTO) {
      this.toast.erro('A foto deve ter até 15 MB.');
      return;
    }

    this.fotoParaRecorte.set(arquivo);
  }

  cancelarRecorte() {
    this.fotoParaRecorte.set(null);
  }

  usarFotoRecortada(arquivo: File) {
    this.fotoParaRecorte.set(null);
    const usuario = this.usuarioEmEdicao();
    if (this.modoDrawer() === 'editar' && usuario) {
      this.enviarFotoDoUsuario(usuario.id, arquivo);
      return;
    }

    this.limparFotoPendente();
    this.fotoPendente.set(arquivo);
    this.previaFotoPendente.set(URL.createObjectURL(arquivo));
  }

  private enviarFotoDoUsuario(idUsuario: number, arquivo: File) {
    this.enviandoFoto.set(true);
    this.usuariosService.enviarFoto(idUsuario, arquivo).subscribe({
      next: res => {
        this.enviandoFoto.set(false);
        this.fotoAtual.set(res.dados?.fotoUrl ?? null);
        this.toast.sucesso('Foto atualizada.');
        this.carregar(this.paginaAtual());
      },
      error: err => {
        this.enviandoFoto.set(false);
        this.toast.erroServidor(err, 'Não foi possível enviar a foto.');
      }
    });
  }

  private limparFotoPendente() {
    const previa = this.previaFotoPendente();
    if (previa) URL.revokeObjectURL(previa);
    this.fotoPendente.set(null);
    this.previaFotoPendente.set(null);
  }

  alternarPerfil(perfilId: number) {
    if (this.perfilIdsSelecionados.has(perfilId)) {
      this.perfilIdsSelecionados.delete(perfilId);
    } else {
      this.perfilIdsSelecionados.add(perfilId);
    }
  }

  salvar() {
    const nome = this.nome.trim();
    const email = this.email.trim();
    if (!nome || !email) {
      this.toast.erro('Nome e e-mail são obrigatórios.');
      return;
    }

    if (this.modoDrawer() === 'criar') {
      if (!this.emailValido(email)) {
        this.toast.erro('Informe um e-mail válido.');
        return;
      }

      if (this.perfilIdsSelecionados.size === 0) {
        this.toast.erro('Escolha ao menos um perfil.');
        return;
      }

      this.salvando.set(true);
      this.usuariosService.criar({ nome, email, perfilIds: Array.from(this.perfilIdsSelecionados), idVendedor: this.idVendedor || null }).subscribe({
        next: usuarioCriado => {
          const mensagem = usuarioCriado.dados!.conviteEnviado === false
            ? 'Usuário criado, mas o e-mail de ativação não foi enviado. Use Reenviar convite.'
            : 'Usuário criado. Enviamos um e-mail para ele ativar a conta.';
          const foto = this.fotoPendente();
          if (!foto) {
            this.finalizar(mensagem);
            return;
          }
          this.usuariosService.enviarFoto(usuarioCriado.dados!.id, foto).subscribe({
            next: () => this.finalizar(mensagem),
            error: () => {
              this.toast.erro('Usuário criado, mas a foto não foi enviada. Edite o usuário e tente de novo.');
              this.finalizar(mensagem);
            }
          });
        },
        error: err => {
          this.salvando.set(false);
          this.toast.erroServidor(err, 'Não foi possível criar o usuário.');
        }
      });
      return;
    }

    if (!this.emailValido(email)) {
      this.toast.erro('Informe um e-mail válido.');
      return;
    }

    const erroHorario = this.podeAdministrarHorario() ? this.blocoHorario()?.validar() : null;
    if (erroHorario) {
      this.toast.erro(erroHorario);
      return;
    }

    this.salvando.set(true);
    const id = this.usuarioEmEdicao()!.id;
    const nomeUsuario = this.usuarioEmEdicao()!.nomeUsuario;
    this.usuariosService.atualizar(id, { nome, email, nomeUsuario }).subscribe({
      next: () => this.aplicarVendedorEPerfis(id, 'Usuário atualizado.'),
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar o usuário.');
      }
    });
  }

  private aplicarVendedorEPerfis(usuarioId: number, mensagemSucesso: string) {
    if (this.idVendedor === this.vendedorDoUsuario(usuarioId)) {
      this.aplicarPerfisEFinalizar(usuarioId, mensagemSucesso);
      return;
    }
    this.usuariosService.definirVendedor(usuarioId, this.idVendedor || null).subscribe({
      next: () => this.aplicarPerfisEFinalizar(usuarioId, mensagemSucesso),
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível ligar o vendedor ao usuário.');
      }
    });
  }

  private aplicarPerfisEFinalizar(usuarioId: number, mensagemSucesso: string) {
    this.usuariosService.atribuirPerfis(usuarioId, { perfilIds: Array.from(this.perfilIdsSelecionados) }).subscribe({
      next: () => this.salvarHorarioEFinalizar(mensagemSucesso),
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Usuário salvo, mas falhou ao atribuir perfis.');
        this.fecharDrawer();
        this.carregar(this.paginaAtual());
      }
    });
  }

  private salvarHorarioEFinalizar(mensagemSucesso: string) {
    const bloco = this.blocoHorario();
    if (!bloco || !this.podeAdministrarHorario()) {
      this.finalizar(mensagemSucesso);
      return;
    }
    bloco.salvar().subscribe({
      next: () => this.finalizar(mensagemSucesso),
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Usuário salvo, mas não foi possível salvar o horário de acesso.');
        this.carregar(this.paginaAtual());
      }
    });
  }

  private finalizar(mensagemSucesso: string) {
    this.salvando.set(false);
    this.toast.sucesso(mensagemSucesso);
    this.fecharDrawer();
    this.carregar(this.paginaAtual());
    this.carregarVinculos();
  }

  emailValido(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  reenviarConvite(usuario: Usuario) {
    this.usuariosService.reenviarConvite(usuario.id).subscribe({
      next: () => this.toast.sucesso('Convite reenviado para ' + usuario.email + '.'),
      error: err => this.toast.erroServidor(err, 'Não foi possível reenviar o convite.')
    });
  }

  alternarBloqueio(usuario: Usuario) {
    const acao = usuario.situacao === 'Bloqueado'
      ? this.usuariosService.desbloquear(usuario.id)
      : this.usuariosService.bloquear(usuario.id);

    acao.subscribe({
      next: () => {
        this.toast.sucesso(usuario.situacao === 'Bloqueado' ? 'Usuário desbloqueado.' : 'Usuário bloqueado.');
        this.carregar(this.paginaAtual());
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível alterar o bloqueio do usuário.')
    });
  }
}
