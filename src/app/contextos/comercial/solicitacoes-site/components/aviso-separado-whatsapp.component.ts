import { Component, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { ToastService } from '../../../../core/feedback/toast.service';
import { CampoMascaraComponent } from '../../../../shared/components/campo-mascara/campo-mascara.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { SolicitacoesSiteService } from '../services/solicitacoes-site.service';

@Component({
  selector: 'app-aviso-separado-whatsapp',
  standalone: true,
  imports: [FormsModule, ModalComponent, CampoMascaraComponent],
  templateUrl: './aviso-separado-whatsapp.component.html'
})
export class AvisoSeparadoWhatsappComponent {
  private readonly service = inject(SolicitacoesSiteService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly solicitacaoId = input<number | null>(null);
  readonly codigo = input<string>('');
  readonly fechar = output<void>();

  readonly carregando = signal(false);
  readonly enviando = signal(false);
  readonly motivo = signal<string | null>(null);
  readonly falhou = signal(false);
  telefone = '';
  mensagem = '';
  mensagemPadrao = '';
  private carga?: Subscription;

  constructor() {
    effect(() => {
      const id = this.solicitacaoId();
      untracked(() => this.abrir(id));
    });
  }

  private abrir(id: number | null): void {
    this.carga?.unsubscribe();
    this.telefone = '';
    this.mensagem = '';
    this.mensagemPadrao = '';
    this.motivo.set(null);
    this.falhou.set(false);
    if (id === null) return;
    this.carregando.set(true);
    this.carga = this.service.obterModeloAvisoWhatsapp(id)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.carregando.set(false))).subscribe({
        next: modelo => {
          this.telefone = modelo.telefone ?? '';
          this.mensagem = this.mensagemPadrao = modelo.mensagem ?? '';
          this.motivo.set(modelo.podeEnviar ? null : (modelo.motivo ?? 'Não é possível enviar o aviso agora.'));
        },
        error: erro => { this.falhou.set(true); this.toast.erroServidor(erro, 'Não foi possível preparar o aviso.'); }
      });
  }

  podeEnviar(): boolean {
    return this.telefone.length >= 10 && this.mensagem.trim().length > 0 && !this.motivo() && !this.falhou() && !this.carregando() && !this.enviando();
  }

  restaurar(): void {
    this.mensagem = this.mensagemPadrao;
  }

  enviar(): void {
    const id = this.solicitacaoId();
    if (id === null || !this.podeEnviar()) return;
    this.enviando.set(true);
    this.service.enviarAvisoWhatsapp(id, { telefone: this.telefone, mensagem: this.mensagem.trim() })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.enviando.set(false))).subscribe({
        next: () => { this.toast.sucesso('Aviso enviado pelo WhatsApp.'); this.fechar.emit(); },
        error: erro => this.toast.erroServidor(erro, 'Não foi possível enviar o aviso.')
      });
  }
}
