import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { Resultado } from '../../../core/models';
import { Paginacao } from '../../../core/models/paginacao.model';
import {
  AssinaturaWebhookResposta, ConexaoRespostasSociais, FiltroInteracoes, InteracaoSocial, PendentesContagem, RespostaSocialConfig,
  RespostaSocialConfigRequisicao, TesteRespostaRequisicao, TesteRespostaResultado
} from '../models/respostas-sociais.model';

@Injectable({ providedIn: 'root' })
export class RespostasSociaisService {
  private readonly api = inject(ApiService);
  private readonly base = '/v1/respostas-sociais';
  readonly pendentes = signal(0);

  obterConfig(canal: number): Observable<Resultado<RespostaSocialConfig>> {
    return this.api.get(`${this.base}/config/${canal}`);
  }

  salvarConfig(canal: number, requisicao: RespostaSocialConfigRequisicao): Observable<Resultado<RespostaSocialConfig>> {
    return this.api.put(`${this.base}/config/${canal}`, requisicao);
  }

  listar(pagina: number, tamanho: number, filtro: FiltroInteracoes): Observable<Resultado<Paginacao<InteracaoSocial>>> {
    return this.api.getPaginado(`${this.base}/interacoes`, { pagina, tamanho }, filtro);
  }

  aprovar(id: number, texto: string | null): Observable<Resultado<InteracaoSocial>> {
    return this.api.post(`${this.base}/interacoes/${id}/aprovar`, { texto });
  }

  ignorar(id: number): Observable<Resultado<InteracaoSocial>> {
    return this.api.post(`${this.base}/interacoes/${id}/ignorar`, {});
  }

  responderManual(id: number, texto: string): Observable<Resultado<InteracaoSocial>> {
    return this.api.post(`${this.base}/interacoes/${id}/responder-manual`, { texto });
  }

  reprocessar(id: number): Observable<Resultado<InteracaoSocial>> {
    return this.api.post(`${this.base}/interacoes/${id}/reprocessar`, {});
  }

  testar(requisicao: TesteRespostaRequisicao): Observable<Resultado<TesteRespostaResultado>> {
    return this.api.post(`${this.base}/testar`, requisicao);
  }

  contarPendentes(): Observable<Resultado<PendentesContagem>> {
    return this.api.get<PendentesContagem>(`${this.base}/pendentes/contagem`).pipe(
      tap(resposta => { if (resposta.sucesso && resposta.dados) this.pendentes.set(resposta.dados.total); })
    );
  }

  obterConexao(): Observable<Resultado<ConexaoRespostasSociais>> {
    return this.api.get(`${this.base}/conexao`);
  }

  assinarWebhook(): Observable<AssinaturaWebhookResposta> {
    return this.api.post<unknown>(`${this.base}/conexao/webhook/assinar`, {}) as unknown as Observable<AssinaturaWebhookResposta>;
  }
}
