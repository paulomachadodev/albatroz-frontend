import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado } from '../../../../core/models';
import {
  AtualizarIntegracaoFeedLocalRequest,
  AtualizarIntegracaoFeedLocalResposta,
  Configuracao,
  EmpresaCertificado,
  EmpresaIntegracao,
  IntegracaoFeedLocal,
  RevelarTokenFeedLocalResposta
} from '../models/configuracao.model';

@Injectable({ providedIn: 'root' })
export class ConfiguracoesService {
  private endpoint = '/v1/configuracoes';
  private endpointCertificado = '/v1/configuracoes/certificado';
  private endpointIntegracao = '/v1/configuracoes/integracao';
  private endpointFeedLocal = '/v1/configuracoes/feed-local';

  constructor(private api: ApiService) {}

  listar(): Observable<Resultado<Configuracao[]>> {
    return this.api.get<Configuracao[]>(this.endpoint);
  }

  atualizar(chave: string, valor: string | null): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${chave}`, { valor });
  }

  obterCertificado(): Observable<Resultado<EmpresaCertificado | null>> {
    return this.api.get<EmpresaCertificado | null>(this.endpointCertificado);
  }

  uploadCertificado(arquivo: File, senha: string, ambienteNfe: string): Observable<Resultado<EmpresaCertificado>> {
    const formulario = new FormData();
    formulario.append('arquivo', arquivo);
    formulario.append('senha', senha);
    formulario.append('ambienteNfe', ambienteNfe);
    return this.api.post<EmpresaCertificado>(this.endpointCertificado, formulario);
  }

  desativarCertificado(id: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpointCertificado}/${id}`);
  }

  obterIntegracao(): Observable<Resultado<EmpresaIntegracao | null>> {
    return this.api.get<EmpresaIntegracao | null>(this.endpointIntegracao);
  }

  atualizarIntegracao(body: { regimeTributario: string; icmsRecuperavel: boolean; pisCofinsRecuperavel: boolean }): Observable<Resultado<EmpresaIntegracao>> {
    return this.api.put<EmpresaIntegracao>(this.endpointIntegracao, body);
  }

  obterFeedLocal(): Observable<Resultado<IntegracaoFeedLocal | null>> {
    return this.api.get<IntegracaoFeedLocal | null>(this.endpointFeedLocal);
  }

  atualizarFeedLocal(body: AtualizarIntegracaoFeedLocalRequest): Observable<Resultado<AtualizarIntegracaoFeedLocalResposta>> {
    return this.api.put<AtualizarIntegracaoFeedLocalResposta>(this.endpointFeedLocal, body);
  }

  revelarTokenFeedLocal(): Observable<Resultado<RevelarTokenFeedLocalResposta>> {
    return this.api.post<RevelarTokenFeedLocalResposta>(`${this.endpointFeedLocal}/revelar-token`, {});
  }
}
