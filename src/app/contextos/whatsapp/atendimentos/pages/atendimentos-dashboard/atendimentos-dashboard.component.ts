import { Component, OnInit, signal, computed, viewChild, effect, ElementRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpContext } from '@angular/common/http';
import { Observable, Subject, Subscription, catchError, exhaustMap, filter, forkJoin, fromEvent, interval, merge, of, switchMap, takeUntil, timeout } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AtendimentosWhatsappService, AtendimentoWhatsappFiltro } from '../../services/atendimentos-whatsapp.service';
import {
  AtendimentoWhatsappResumo,
  AtendimentoWhatsappMensal,
  AtendimentoWhatsappDiario,
  AtendimentoWhatsappMensagem,
  AtendimentoWhatsappStatus,
  SituacaoContagemAtendimento
} from '../../models/atendimento-whatsapp.model';
import { SEM_CARREGAMENTO_DE_PAGINA } from '../../../../../core/carregamento/carregamento-pagina.interceptor';
import { Resultado, Paginacao } from '../../../../../core/models';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { ConfirmService } from '../../../../../core/feedback/confirm.service';
import { AgenteAtendimentoService } from '../../../../administracao/configuracoes/services/agente-atendimento.service';
import { ContatosService } from '../../../../contatos/services/contatos.service';
import { ContatoBusca } from '../../../../contatos/models/contato-busca.model';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { SpinnerComponent } from '../../../../../shared/components/spinner/spinner.component';
import { ListagemPaginadaComponent } from '../../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { DrawerComponent } from '../../../../../shared/components/drawer/drawer.component';
import { ThOrdenavelComponent, Ordenacao } from '../../../../../shared/components/th-ordenavel/th-ordenavel.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';

const DISTANCIA_DO_FIM_PX = 80;
const ORDENACAO_INICIAL: Ordenacao = { campo: 'ultimaMensagem', direcao: 'desc' };

export const INTERVALO_ATUALIZACAO_MS = 30000;
export const TEMPO_LIMITE_ATUALIZACAO_MS = 20000;

interface ConsultaListagem {
  filtro: AtendimentoWhatsappFiltro;
  pagina: number;
  tamanho: number;
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const STATUS_CLASSES: Record<AtendimentoWhatsappStatus, string> = {
  'Ativo': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  'Aguardando': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  'Com atendente': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  'Encerrado': 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
};

const ROTULOS_STATUS: Record<AtendimentoWhatsappStatus, string> = {
  'Ativo': 'Ativo',
  'Aguardando': 'Aguardando',
  'Com atendente': 'Atendente',
  'Encerrado': 'Encerrado'
};

const COR_GRAFICO = '#1754cf';

interface GraficoAtendimentos {
  labels: string[];
  datasets: DatasetGraficoBarras[];
  detalhes: string[];
}

function mesmoGrafico(atual: GraficoAtendimentos, novo: GraficoAtendimentos): boolean {
  return JSON.stringify(atual) === JSON.stringify(novo);
}

const REMETENTE_ROTULO_CLASSES: Record<string, string> = {
  'Cliente': 'bg-slate-300 text-slate-700 dark:bg-slate-600 dark:text-slate-200',
  'Albia': 'bg-amber-200 text-amber-800 dark:bg-amber-800/60 dark:text-amber-200',
  'Atendente': 'bg-blue-200 text-blue-800 dark:bg-blue-800/60 dark:text-blue-200',
  'Sistema': 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
};

const REMETENTE_BOLHA_CLASSES: Record<string, string> = {
  'Cliente': 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
  'Albia': 'bg-amber-50 text-slate-800 dark:bg-amber-900/30 dark:text-amber-50',
  'Atendente': 'bg-blue-50 text-slate-800 dark:bg-blue-900/30 dark:text-blue-50',
  'Sistema': 'bg-slate-100 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400'
};
import { MascaraPipe } from '../../../../../shared/pipes/formatacao.pipes';
import { BotaoAjudaComponent } from '../../../../../shared/components/botao-ajuda/botao-ajuda.component';

import { DatasetGraficoBarras, GraficoBarrasComponent } from '../../../../../shared/components/grafico-barras/grafico-barras.component';

@Component({
  selector: 'app-atendimentos-dashboard',
  standalone: true,
  imports: [MascaraPipe, BtnIconeComponent, BotaoAjudaComponent,
    CommonModule,
    FormsModule,
    ModalComponent,
    PageHeaderComponent,
    SpinnerComponent,
    ListagemPaginadaComponent,
    DrawerComponent,
    ThOrdenavelComponent,
    BreadcrumbComponent,
    GraficoBarrasComponent
  ],
  templateUrl: './atendimentos-dashboard.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class AtendimentosDashboardComponent implements OnInit {
  readonly situacaoContagem = SituacaoContagemAtendimento;
  carregando = signal(true);
  itens = signal<AtendimentoWhatsappResumo[]>([]);
  totalRegistros = signal(0);
  paginaAtual = signal(1);
  totalPaginas = signal(1);
  tamanhoPagina = signal(10);

  mensal = signal<AtendimentoWhatsappMensal[]>([]);
  processandoVinculo = signal(false);
  vinculandoWhatsappId = signal<string | null>(null);
  contatoSelecionado = signal<ContatoBusca | null>(null);
  termoContato = '';
  resultadosContato = signal<ContatoBusca[]>([]);
  buscandoContato = signal(false);
  private debounceContato?: ReturnType<typeof setTimeout>;

  anoAtual = new Date().getFullYear();
  mesAtual = new Date().getMonth() + 1;
  anoMensal = this.anoAtual;
  filtro: AtendimentoWhatsappFiltro = this.filtroDoMes();

  ordenacaoAtual = signal<Ordenacao | null>({ ...ORDENACAO_INICIAL });

  // Gráfico diário
  diario = signal<AtendimentoWhatsappDiario[]>([]);
  anoDiario = this.anoAtual;
  mesDiario = this.mesAtual;

  // Drawer de histórico de mensagens
  historicoAberto = signal(false);
  atendimentoIdHistorico = signal<number | null>(null);
  protocoloHistorico = signal<string | null>(null);
  nomeContatoHistorico = signal<string | null>(null);
  mensagens = signal<AtendimentoWhatsappMensagem[]>([]);
  carregandoMensagens = signal(false);
  termoBuscaMensagem = signal('');

  private readonly listaMensagens = viewChild<ElementRef<HTMLElement>>('listaMensagens');

  readonly rotulosStatus = ROTULOS_STATUS;

  graficoMensal = computed(() => this.montarGrafico(
    this.mensal().map(m => ({ rotulo: this.labelMes(m.mes), total: m.totalAtendimentos, semResposta: m.totalSemResposta }))
  ), { equal: mesmoGrafico });

  graficoDiario = computed(() => this.montarGrafico(
    this.diario().map(d => ({ rotulo: String(d.dia), total: d.totalAtendimentos, semResposta: d.totalSemResposta }))
  ), { equal: mesmoGrafico });

  listasAguardando = signal(0);

  semRespostaNoAno = computed(() => this.mensal().reduce((soma, m) => soma + m.totalSemResposta, 0));
  semRespostaNoMes = computed(() => this.diario().reduce((soma, d) => soma + d.totalSemResposta, 0));

  mensagensFiltradas = computed(() => {
    const termo = this.termoBuscaMensagem().trim().toLowerCase();
    if (!termo) return this.mensagens();
    return this.mensagens().filter(m => (m.mensagem ?? '').toLowerCase().includes(termo));
  });

  tituloHistorico = computed(() => {
    const protocolo = this.protocoloHistorico();
    return protocolo ? `Atendimento ${protocolo}` : '';
  });

  bloqueando = signal<string | null>(null);

  readonly idDoAtendimento = (item: AtendimentoWhatsappResumo) => item.id;

  private readonly destroyRef = inject(DestroyRef);
  private readonly acaoDoUsuario = new Subject<void>();
  private consultaExibida!: ConsultaListagem;
  private buscaDaListagem?: Subscription;
  private buscaDasListasAguardando?: Subscription;
  private buscaMensal?: Subscription;
  private buscaDiaria?: Subscription;

  constructor(
    private atendimentosService: AtendimentosWhatsappService,
    private contatosService: ContatosService,
    private agenteAtendimentoService: AgenteAtendimentoService,
    private confirm: ConfirmService,
    private toast: ToastService,
    private sanitizer: DomSanitizer
  ) {
    effect(onCleanup => this.manterConversaNoFim(this.listaMensagens()?.nativeElement, onCleanup));
  }

  private manterConversaNoFim(lista: HTMLElement | undefined, onCleanup: (limpar: () => void) => void) {
    const rolagem = lista?.closest<HTMLElement>('.overflow-y-auto');
    if (!lista || !rolagem) return;
    let noFim = true;
    const irParaFim = () => { rolagem.scrollTop = rolagem.scrollHeight; };
    const aoRolar = () => {
      noFim = rolagem.scrollHeight - rolagem.scrollTop - rolagem.clientHeight <= DISTANCIA_DO_FIM_PX;
    };
    const observador = new ResizeObserver(() => { if (noFim) irParaFim(); });
    irParaFim();
    observador.observe(lista);
    rolagem.addEventListener('scroll', aoRolar, { passive: true });
    onCleanup(() => {
      observador.disconnect();
      rolagem.removeEventListener('scroll', aoRolar);
    });
  }

  ngOnInit() {
    this.carregarMensal();
    this.carregarDiario();
    this.carregar();
    this.iniciarAtualizacaoAutomatica();
  }

  carregarMensal() {
    this.acaoDoUsuario.next();
    this.buscaMensal?.unsubscribe();
    this.buscaMensal = this.atendimentosService.porMes(this.anoMensal).subscribe({
      next: res => this.mensal.set(res.dados ?? [])
    });
  }

  carregarDiario() {
    this.acaoDoUsuario.next();
    this.buscaDiaria?.unsubscribe();
    this.buscaDiaria = this.atendimentosService.porDia(this.anoDiario, this.mesDiario).subscribe({
      next: res => this.diario.set(res.dados ?? [])
    });
  }

  aoClicarBarraMensal(barra: { index: number }) {
    const mes = this.mensal()[barra.index];
    if (mes) this.aoClicarMesMensal(mes);
  }

  aoClicarMesMensal(m: AtendimentoWhatsappMensal) {
    this.anoDiario = m.ano;
    this.mesDiario = m.mes;
    this.carregarDiario();
  }

  carregarListasAguardando() {
    this.buscaDasListasAguardando?.unsubscribe();
    this.buscaDasListasAguardando = this.buscarListasAguardando().subscribe({
      next: res => this.listasAguardando.set(res.dados?.totalRegistros ?? 0)
    });
  }

  verListasAguardando() {
    this.filtro = { tipo: 'lista_pendente', ordenarPor: ORDENACAO_INICIAL.campo, direcao: ORDENACAO_INICIAL.direcao };
    this.ordenacaoAtual.set({ ...ORDENACAO_INICIAL });
    this.carregar(1);
  }

  carregar(pagina = 1) {
    this.acaoDoUsuario.next();
    this.carregando.set(true);
    this.carregarListasAguardando();
    const consulta: ConsultaListagem = {
      filtro: { ...this.filtro, de: this.filtro.de || undefined, ate: this.filtro.ate || undefined },
      pagina,
      tamanho: this.tamanhoPagina()
    };
    this.consultaExibida ??= consulta;
    this.buscaDaListagem?.unsubscribe();
    this.buscaDaListagem = this.buscarListagem(consulta).subscribe({
      next: res => {
        this.consultaExibida = consulta;
        this.exibirListagem(res.dados);
        this.carregando.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar os atendimentos.');
        this.restaurarEscolhasExibidas();
        this.carregando.set(false);
      }
    });
  }

  private iniciarAtualizacaoAutomatica() {
    merge(interval(INTERVALO_ATUALIZACAO_MS), fromEvent(document, 'visibilitychange')).pipe(
      filter(() => document.visibilityState === 'visible' && !this.carregando()),
      exhaustMap(() => this.buscarEmSegundoPlano().pipe(takeUntil(this.acaoDoUsuario))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(({ listagem, listasAguardando, mensal, diario }) => {
      if (listagem?.dados) this.exibirListagem(listagem.dados);
      if (listasAguardando?.dados) this.listasAguardando.set(listasAguardando.dados.totalRegistros);
      if (mensal?.dados) this.mensal.set(mensal.dados);
      if (diario?.dados) this.diario.set(diario.dados);
    });
  }

  private buscarEmSegundoPlano() {
    this.atualizarMesAtual();
    const contexto = new HttpContext().set(SEM_CARREGAMENTO_DE_PAGINA, true);
    const ignorarFalha = <T>(busca: Observable<T>) =>
      busca.pipe(timeout(TEMPO_LIMITE_ATUALIZACAO_MS), catchError(() => of(null)));
    return forkJoin({
      listagem: ignorarFalha(this.buscarListagem(this.consultaExibida, contexto)),
      listasAguardando: ignorarFalha(this.buscarListasAguardando(contexto)),
      mensal: ignorarFalha(this.atendimentosService.porMes(this.anoMensal, contexto)),
      diario: ignorarFalha(this.atendimentosService.porDia(this.anoDiario, this.mesDiario, contexto))
    });
  }

  private buscarListagem(consulta: ConsultaListagem, contexto?: HttpContext): Observable<Resultado<Paginacao<AtendimentoWhatsappResumo>>> {
    const buscar = (pagina: number) =>
      this.atendimentosService.listar({ pagina, tamanho: consulta.tamanho }, consulta.filtro, contexto);
    return buscar(consulta.pagina).pipe(
      switchMap(res => consulta.pagina > 1 && res.dados?.dados.length === 0 ? buscar(1) : of(res))
    );
  }

  private buscarListasAguardando(contexto?: HttpContext): Observable<Resultado<Paginacao<AtendimentoWhatsappResumo>>> {
    return this.atendimentosService.listar({ pagina: 1, tamanho: 1 }, { tipo: 'lista_pendente' }, contexto);
  }

  private exibirListagem(listagem: Paginacao<AtendimentoWhatsappResumo> | null | undefined) {
    this.itens.set(listagem?.dados ?? []);
    this.totalRegistros.set(listagem?.totalRegistros ?? 0);
    this.paginaAtual.set(listagem?.paginaAtual ?? 1);
    this.totalPaginas.set(listagem?.totalPaginas ?? 1);
    this.consultaExibida = { ...this.consultaExibida, pagina: this.paginaAtual() };
  }

  private restaurarEscolhasExibidas() {
    const { filtro, tamanho } = this.consultaExibida;
    this.tamanhoPagina.set(tamanho);
    if (!filtro.ordenarPor || !filtro.direcao) return;
    this.ordenacaoAtual.set({ campo: filtro.ordenarPor, direcao: filtro.direcao });
    this.filtro.ordenarPor = filtro.ordenarPor;
    this.filtro.direcao = filtro.direcao;
  }

  aoOrdenar(ordenacao: Ordenacao) {
    this.ordenacaoAtual.set(ordenacao);
    this.filtro.ordenarPor = ordenacao.campo;
    this.filtro.direcao = ordenacao.direcao;
    this.carregar(1);
  }

  aplicarFiltros() {
    if (this.filtro.de && this.filtro.ate && this.filtro.de > this.filtro.ate) {
      this.toast.erro('A data inicial não pode ser maior que a final.');
      return;
    }
    this.carregar(1);
  }

  limparFiltros() {
    const graficosAvancados = this.atualizarMesAtual();
    if (graficosAvancados.mensal) this.carregarMensal();
    if (graficosAvancados.diario) this.carregarDiario();
    this.filtro = this.filtroDoMes();
    this.ordenacaoAtual.set({ ...ORDENACAO_INICIAL });
    this.carregar(1);
  }

  private agora(): Date {
    return new Date();
  }

  private atualizarMesAtual(): { mensal: boolean; diario: boolean } {
    const hoje = this.agora();
    const ano = hoje.getFullYear();
    const mes = hoje.getMonth() + 1;
    if (ano === this.anoAtual && mes === this.mesAtual) return { mensal: false, diario: false };

    const periodoAnterior = this.periodoDoMes();
    const diarioNoPadrao = this.anoDiario == this.anoAtual && this.mesDiario == this.mesAtual;
    const mensalNoPadrao = this.anoMensal == this.anoAtual;
    const anoMudou = ano !== this.anoAtual;
    this.anoAtual = ano;
    this.mesAtual = mes;

    if (diarioNoPadrao) {
      this.anoDiario = ano;
      this.mesDiario = mes;
    }
    if (mensalNoPadrao) this.anoMensal = ano;

    const ehPeriodoAnterior = (filtro: AtendimentoWhatsappFiltro) =>
      filtro.de === periodoAnterior.de && filtro.ate === periodoAnterior.ate;
    if (ehPeriodoAnterior(this.consultaExibida.filtro)) {
      const periodoNovo = this.periodoDoMes();
      this.consultaExibida = { ...this.consultaExibida, filtro: { ...this.consultaExibida.filtro, ...periodoNovo } };
      if (ehPeriodoAnterior(this.filtro)) Object.assign(this.filtro, periodoNovo);
    }

    return { mensal: mensalNoPadrao && anoMudou, diario: diarioNoPadrao };
  }

  private filtroDoMes(): AtendimentoWhatsappFiltro {
    return {
      ...this.periodoDoMes(),
      contagem: SituacaoContagemAtendimento.Atendimento,
      ordenarPor: ORDENACAO_INICIAL.campo,
      direcao: ORDENACAO_INICIAL.direcao
    };
  }

  private periodoDoMes(): { de: string; ate: string } {
    const doisDigitos = (valor: number) => String(valor).padStart(2, '0');
    const ultimoDia = new Date(this.anoAtual, this.mesAtual, 0).getDate();
    const prefixo = `${this.anoAtual}-${doisDigitos(this.mesAtual)}`;
    return {
      de: `${prefixo}-01`,
      ate: `${prefixo}-${doisDigitos(ultimoDia)}`
    };
  }

  aoMudarPagina(pagina: number) {
    this.carregar(pagina);
  }

  aoMudarTamanhoPagina(tamanho: number) {
    this.tamanhoPagina.set(tamanho);
    this.carregar(1);
  }

  processarVinculoAutomatico() {
    this.processandoVinculo.set(true);
    this.atendimentosService.processarVinculoAutomatico().subscribe({
      next: res => {
        this.toast.sucesso(`${res.dados?.vinculados ?? 0} contato(s) vinculado(s) automaticamente.`);
        this.processandoVinculo.set(false);
        this.carregar(this.paginaAtual());
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível processar o vínculo automático.');
        this.processandoVinculo.set(false);
      }
    });
  }

  async bloquearContato(item: AtendimentoWhatsappResumo, event?: Event) {
    event?.stopPropagation();
    const nome = item.nomeContato || item.nomeWhatsapp || 'este contato';
    const confirmado = await this.confirm.confirmar(
      `Bloquear ${nome} pra Albia?`,
      'A Albia para de responder automaticamente este contato. O histórico é mantido.',
      { textoConfirmar: 'Bloquear' }
    );
    if (!confirmado) return;
    this.bloqueando.set(item.whatsappId);
    this.agenteAtendimentoService.adicionarBloqueado({
      identificador: item.whatsappId,
      nome: item.nomeContato || item.nomeWhatsapp || item.whatsappId,
      motivo: null
    }).subscribe({
      next: res => {
        this.bloqueando.set(null);
        if (!res.sucesso) { this.toast.erro('Não foi possível bloquear.'); return; }
        this.toast.sucesso(`${nome} bloqueado. A Albia não atenderá mais esse contato.`);
      },
      error: err => { this.bloqueando.set(null); this.toast.erroServidor(err, 'Não foi possível bloquear.'); }
    });
  }

  abrirVinculoManual(item: AtendimentoWhatsappResumo, event?: Event) {
    event?.stopPropagation();
    this.vinculandoWhatsappId.set(item.whatsappId);
    this.contatoSelecionado.set(
      item.idContato && item.nomeContato ? { id: item.idContato, nome: item.nomeContato } : null
    );
    this.termoContato = '';
    this.resultadosContato.set([]);
  }

  fecharVinculoManual() {
    this.vinculandoWhatsappId.set(null);
    this.contatoSelecionado.set(null);
  }

  aoDigitarContato(valor: string) {
    this.termoContato = valor;
    this.contatoSelecionado.set(null);
    if (this.debounceContato) clearTimeout(this.debounceContato);
    if (valor.trim().length < 2) { this.resultadosContato.set([]); return; }

    this.debounceContato = setTimeout(() => {
      this.buscandoContato.set(true);
      this.contatosService.buscar(valor.trim()).subscribe({
        next: res => {
          this.resultadosContato.set(res.dados ?? []);
          this.buscandoContato.set(false);
        },
        error: () => this.buscandoContato.set(false)
      });
    }, 300);
  }

  selecionarContato(contato: ContatoBusca) {
    this.contatoSelecionado.set(contato);
    this.termoContato = contato.nome;
    this.resultadosContato.set([]);
  }

  confirmarVinculoManual() {
    const whatsappId = this.vinculandoWhatsappId();
    const contato = this.contatoSelecionado();
    if (!whatsappId || !contato) return;

    this.atendimentosService.vincular(whatsappId, contato.id).subscribe({
      next: () => {
        this.toast.sucesso('Vínculo salvo.');
        this.fecharVinculoManual();
        this.carregar(this.paginaAtual());
      },
      error: err => this.toast.erroServidor(err, 'Não foi possível vincular.')
    });
  }

  abrirHistorico(item: AtendimentoWhatsappResumo) {
    this.atendimentoIdHistorico.set(item.id);
    this.protocoloHistorico.set(item.protocolo);
    this.nomeContatoHistorico.set(item.nomeContato || item.nomeWhatsapp || null);
    this.mensagens.set([]);
    this.termoBuscaMensagem.set('');
    this.historicoAberto.set(true);
    this.carregandoMensagens.set(true);

    this.atendimentosService.mensagens(item.id).subscribe({
      next: res => {
        this.mensagens.set(res.dados ?? []);
        this.carregandoMensagens.set(false);
      },
      error: err => {
        this.toast.erroServidor(err, 'Não foi possível carregar o histórico.');
        this.carregandoMensagens.set(false);
      }
    });
  }

  fecharHistorico() {
    this.historicoAberto.set(false);
    this.atendimentoIdHistorico.set(null);
    this.protocoloHistorico.set(null);
    this.nomeContatoHistorico.set(null);
    this.mensagens.set([]);
    this.termoBuscaMensagem.set('');
  }

  private montarGrafico(pontos: { rotulo: string; total: number; semResposta: number }[]): GraficoAtendimentos {
    return {
      labels: pontos.map(p => p.rotulo),
      datasets: [{ label: 'Atendimentos', data: pontos.map(p => p.total), color: COR_GRAFICO }],
      detalhes: pontos.map(p => p.semResposta > 0 ? `Sem resposta: ${p.semResposta}` : '')
    };
  }

  labelMes(mes: number): string {
    return MESES[mes - 1] ?? String(mes);
  }

  classeStatus(status: AtendimentoWhatsappStatus): string {
    return STATUS_CLASSES[status] ?? STATUS_CLASSES['Encerrado'];
  }

  rotuloStatus(status: AtendimentoWhatsappStatus): string {
    return ROTULOS_STATUS[status] ?? status;
  }

  classeRotuloRemetente(quem: string): string {
    return REMETENTE_ROTULO_CLASSES[quem] ?? REMETENTE_ROTULO_CLASSES['Cliente'];
  }

  classeBolhaRemetente(quem: string): string {
    return REMETENTE_BOLHA_CLASSES[quem] ?? REMETENTE_BOLHA_CLASSES['Cliente'];
  }

  alinhamentoRemetente(quem: string): 'esquerda' | 'direita' | 'centro' {
    if (quem === 'Cliente') return 'esquerda';
    if (quem === 'Sistema') return 'centro';
    return 'direita';
  }

  rotuloRemetente(quem: string): string {
    if (quem === 'Cliente') return this.nomeContatoHistorico() || 'Cliente';
    return quem;
  }

  formatarMensagem(texto: string | null): SafeHtml {
    const bruto = texto ?? '—';

    const escapado = bruto
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    const comLinks = escapado.replace(
      /(https?:\/\/[^\s<]+)/g,
      url => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="underline text-primary">${url}</a>`
    );

    const comNegrito = comLinks.replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');

    return this.sanitizer.bypassSecurityTrustHtml(comNegrito);
  }
}
