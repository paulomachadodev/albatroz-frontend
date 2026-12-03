import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, takeUntil } from 'rxjs';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { Resultado } from '../../../../../core/models';
import { WhatsappMetaSaude, apresentarSaudeWhatsappMeta } from '../../models/whatsapp-meta.model';
import { WhatsappMetaService } from '../../services/whatsapp-meta.service';
import { ConfiguracaoFormularioBase } from './configuracao-formulario.base';

@Component({
  selector: 'app-whatsapp-meta-saude', standalone: true,
  imports: [DatePipe],
  templateUrl: './whatsapp-meta-saude.component.html', host: { class: 'block' }
})
export class WhatsappMetaSaudeComponent extends ConfiguracaoFormularioBase implements OnInit {
  private readonly service = inject(WhatsappMetaService);
  private readonly toast = inject(ToastService);

  readonly carregando = signal(true);
  readonly atualizando = signal(false);
  readonly saude = signal<WhatsappMetaSaude | null>(null);
  readonly erro = signal<string | null>(null);
  readonly itens = computed(() => {
    const saude = this.saude();
    return saude ? apresentarSaudeWhatsappMeta(saude) : [];
  });

  override registrarAlteracao(): void {}

  ngOnInit(): void {
    this.consultar();
  }

  consultar(): void {
    if (!this.contextoValido() || this.atualizando()) return;
    this.atualizando.set(true);
    this.erro.set(null);
    this.service.obterSaude().pipe(
      takeUntil(this.contextoEncerrado), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.atualizando.set(false); this.carregando.set(false); })
    ).subscribe({
      next: resposta => {
        if (!resposta.sucesso || !resposta.dados) { this.erro.set(mensagemDaFalha(resposta, 'Não foi possível consultar a saúde do número.')); return; }
        this.saude.set(resposta.dados);
      },
      error: erro => this.erro.set(this.toast.mensagemServidor(erro, 'Não foi possível consultar a saúde do número.'))
    });
  }
}

export function mensagemDaFalha(resposta: Resultado<unknown>, padrao: string): string {
  return resposta.mensagem ?? resposta.erros?.[0]?.mensagem ?? padrao;
}
