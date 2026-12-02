import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado } from '../../../../core/models';
import { WhatsappMetaConexao, WhatsappMetaConexaoRequisicao, WhatsappMetaTeste } from '../models/whatsapp-meta.model';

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
}
