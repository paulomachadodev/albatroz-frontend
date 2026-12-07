import { HttpContext } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado, Paginacao } from '../../../../core/models';
import { ParametrosPaginacao } from '../../../../core/models/paginacao.model';
import {
  AtendimentoWhatsappResumo,
  AtendimentoWhatsappMensal,
  AtendimentoWhatsappDiario,
  AtendimentoWhatsappMensagem,
  AtendimentoWhatsappStatus,
  SituacaoContagemAtendimento
} from '../models/atendimento-whatsapp.model';

export interface AtendimentoWhatsappFiltro {
  ano?: number;
  mes?: number;
  de?: string;
  ate?: string;
  tipo?: 'com_handoff' | 'lista_escolar' | 'lista_pendente';
  status?: AtendimentoWhatsappStatus;
  contagem?: SituacaoContagemAtendimento;
  ordenarPor?: string;
  direcao?: 'asc' | 'desc';
}

@Injectable({ providedIn: 'root' })
export class AtendimentosWhatsappService {
  private endpoint = '/v1/atendimento/whatsapp';

  constructor(private api: ApiService) {}

  listar(paginacao: ParametrosPaginacao, filtros?: AtendimentoWhatsappFiltro, contexto?: HttpContext): Observable<Resultado<Paginacao<AtendimentoWhatsappResumo>>> {
    return this.api.getPaginado<AtendimentoWhatsappResumo>(this.endpoint, paginacao, filtros, contexto);
  }

  porMes(ano: number, contexto?: HttpContext): Observable<Resultado<AtendimentoWhatsappMensal[]>> {
    return this.api.get<AtendimentoWhatsappMensal[]>(`${this.endpoint}/por-mes`, { ano }, contexto);
  }

  porDia(ano: number, mes: number, contexto?: HttpContext): Observable<Resultado<AtendimentoWhatsappDiario[]>> {
    return this.api.get<AtendimentoWhatsappDiario[]>(`${this.endpoint}/por-dia`, { ano, mes }, contexto);
  }

  mensagens(atendimentoId: number): Observable<Resultado<AtendimentoWhatsappMensagem[]>> {
    return this.api.get<AtendimentoWhatsappMensagem[]>(`${this.endpoint}/${atendimentoId}/mensagens`);
  }

  vincular(whatsappId: string, idContato: number): Observable<Resultado<void>> {
    return this.api.post<void>(`${this.endpoint}/${whatsappId}/vincular`, { idContato });
  }

  processarVinculoAutomatico(): Observable<Resultado<{ vinculados: number }>> {
    return this.api.post<{ vinculados: number }>(`${this.endpoint}/processar-vinculo-automatico`, {});
  }
}
