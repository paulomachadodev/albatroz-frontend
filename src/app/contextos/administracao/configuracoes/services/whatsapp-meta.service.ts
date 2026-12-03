import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado } from '../../../../core/models';
import { AlvoWebhookMeta, WhatsappMetaConexao, WhatsappMetaConexaoRequisicao, WhatsappMetaSaude, WhatsappMetaTeste, WhatsappMetaWebhook, WhatsappMetaWebhookOverrideRequisicao } from '../models/whatsapp-meta.model';

export function resultadoSemConteudo(resposta: Resultado<null> | null): Resultado<null> {
  return resposta ?? { sucesso: true };
}

@Injectable({ providedIn: 'root' })
export class WhatsappMetaService {
  private readonly api = inject(ApiService);
  private readonly base = '/v1/whatsapp-meta';

  obterConexao(): Observable<Resultado<WhatsappMetaConexao>> {
    return this.api.get(`${this.base}/conexao`);
  }

  salvarConexao(requisicao: WhatsappMetaConexaoRequisicao): Observable<Resultado<WhatsappMetaConexao>> {
    return this.api.put(`${this.base}/conexao`, requisicao);
  }

  testarConexao(): Observable<Resultado<WhatsappMetaConexao>> {
    return this.api.post(`${this.base}/conexao/testar`, {});
  }

  enviarMensagemTeste(telefone: string): Observable<Resultado<WhatsappMetaTeste>> {
    return this.api.post(`${this.base}/mensagens/teste`, { telefone });
  }

  removerConexao(): Observable<Resultado<null>> {
    return this.api.delete(`${this.base}/conexao`);
  }

  obterSaude(): Observable<Resultado<WhatsappMetaSaude>> {
    return this.api.get(`${this.base}/saude`);
  }

  obterWebhook(): Observable<Resultado<WhatsappMetaWebhook>> {
    return this.api.get(`${this.base}/webhook`);
  }

  assinarWebhook(): Observable<Resultado<null>> {
    return this.api.post<null>(`${this.base}/webhook/assinar`, null).pipe(map(resultadoSemConteudo));
  }

  alterarEnderecoWebhook(requisicao: WhatsappMetaWebhookOverrideRequisicao): Observable<Resultado<null>> {
    return this.api.post<null>(`${this.base}/webhook/override`, requisicao).pipe(map(resultadoSemConteudo));
  }

  removerEnderecoWebhook(alvo: AlvoWebhookMeta): Observable<Resultado<null>> {
    return this.api.delete<null>(`${this.base}/webhook/override?alvo=${alvo}`).pipe(map(resultadoSemConteudo));
  }
}
