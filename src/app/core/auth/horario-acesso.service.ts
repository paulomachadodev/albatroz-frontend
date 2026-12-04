import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, Injector, computed, effect, inject, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { SEM_CARREGAMENTO_DE_PAGINA } from '../carregamento/carregamento-pagina.interceptor';
import { ToastService } from '../feedback/toast.service';
import { Resultado } from '../models/resultado.model';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { FUSO_PADRAO, formatarHoraNoFuso, guardarAviso } from './fora-do-horario';

export interface MeuHorarioAcesso {
  restrito: boolean;
  agoraLiberado: boolean;
  fimDaFaixaAtual: string | null;
  proximaAbertura: string | null;
  fusoHorario: string;
}

export const ANTECEDENCIA_AVISO_MS = 5 * 60 * 1000;
export const ESPERA_MINIMA_MS = 5 * 1000;
const LIMITE_TIMER_MS = 2_147_000_000;

export interface AgendamentoFimDeAcesso {
  avisoEmMs: number | null;
  reconsultarEmMs: number | null;
}

export function agendarFimDeAcesso(fimDaFaixaAtual: string | null, agoraMs: number, antecedenciaMs = ANTECEDENCIA_AVISO_MS): AgendamentoFimDeAcesso {
  const fim = fimDaFaixaAtual ? Date.parse(fimDaFaixaAtual) : Number.NaN;
  if (Number.isNaN(fim)) return { avisoEmMs: null, reconsultarEmMs: null };
  const restante = fim - agoraMs;
  const avisoEmMs = restante > 0 ? Math.max(restante - antecedenciaMs, 0) : null;
  const reconsultarEmMs = Math.min(Math.max(restante, ESPERA_MINIMA_MS), LIMITE_TIMER_MS);
  return { avisoEmMs: avisoEmMs === null ? null : Math.min(avisoEmMs, LIMITE_TIMER_MS), reconsultarEmMs };
}

@Injectable({ providedIn: 'root' })
export class HorarioAcessoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly usuarioId = computed(() => this.auth.usuario()?.id ?? null);

  private temporizadorAviso: ReturnType<typeof setTimeout> | null = null;
  private temporizadorFim: ReturnType<typeof setTimeout> | null = null;
  private fimAvisado: string | null = null;
  private iniciado = false;

  iniciar(): void {
    if (this.iniciado) return;
    this.iniciado = true;

    effect(() => {
      const id = this.usuarioId();
      untracked(() => (id === null ? this.cancelar() : this.consultar()));
    }, { injector: this.injector });

    this.auth.sessaoAtualizada$.subscribe(() => this.consultar());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.consultar();
    });
  }

  consultar(): void {
    if (!this.auth.usuario()) return;
    const contexto = new HttpContext().set(SEM_CARREGAMENTO_DE_PAGINA, true);
    this.http.get<Resultado<MeuHorarioAcesso>>(`${environment.apiUrl}/v1/usuarios/meu-horario-acesso`, { context: contexto }).subscribe({
      next: res => {
        if (res.dados) this.aplicar(res.dados);
      },
      error: () => void 0
    });
  }

  private aplicar(horario: MeuHorarioAcesso): void {
    this.cancelar();
    if (!horario.restrito) return;

    if (!horario.agoraLiberado) {
      this.encerrar(horario);
      return;
    }

    const agendamento = agendarFimDeAcesso(horario.fimDaFaixaAtual, Date.now());
    const fuso = horario.fusoHorario || FUSO_PADRAO;

    if (agendamento.avisoEmMs !== null && horario.fimDaFaixaAtual && this.fimAvisado !== horario.fimDaFaixaAtual) {
      const fim = horario.fimDaFaixaAtual;
      this.temporizadorAviso = setTimeout(() => {
        this.fimAvisado = fim;
        this.toast.aviso(`Seu acesso termina às ${formatarHoraNoFuso(fim, fuso)}.`, 'Salve o que estiver fazendo.');
      }, agendamento.avisoEmMs);
    }

    if (agendamento.reconsultarEmMs !== null) {
      this.temporizadorFim = setTimeout(() => this.consultar(), agendamento.reconsultarEmMs);
    }
  }

  private encerrar(horario: MeuHorarioAcesso): void {
    guardarAviso({ mensagem: 'Acesso fora do horário permitido.', proximaAbertura: horario.proximaAbertura, fusoHorario: horario.fusoHorario });
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  private cancelar(): void {
    if (this.temporizadorAviso) clearTimeout(this.temporizadorAviso);
    if (this.temporizadorFim) clearTimeout(this.temporizadorFim);
    this.temporizadorAviso = null;
    this.temporizadorFim = null;
  }
}
