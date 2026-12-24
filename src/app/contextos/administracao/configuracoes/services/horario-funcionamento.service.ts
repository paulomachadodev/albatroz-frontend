import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado } from '../../../../core/models/resultado.model';
import { ExcecaoHorario, ExcecaoHorarioRequisicao } from '../../../../shared/models/horario-acesso.model';
import { HorarioFuncionamento, HorarioFuncionamentoRequisicao } from '../models/horario-funcionamento.model';

@Injectable({ providedIn: 'root' })
export class HorarioFuncionamentoService {
  private readonly api = inject(ApiService);
  private readonly endpoint = '/v1/configuracoes/horario-funcionamento';

  obter(): Observable<Resultado<HorarioFuncionamento>> {
    return this.api.get<HorarioFuncionamento>(this.endpoint);
  }

  salvar(requisicao: HorarioFuncionamentoRequisicao): Observable<Resultado<HorarioFuncionamento>> {
    return this.api.put<HorarioFuncionamento>(this.endpoint, requisicao);
  }

  criarDiaEspecial(requisicao: ExcecaoHorarioRequisicao): Observable<Resultado<ExcecaoHorario>> {
    return this.api.post<ExcecaoHorario>(`${this.endpoint}/dias-especiais`, requisicao);
  }

  atualizarDiaEspecial(id: number, requisicao: ExcecaoHorarioRequisicao): Observable<Resultado<ExcecaoHorario>> {
    return this.api.put<ExcecaoHorario>(`${this.endpoint}/dias-especiais/${id}`, requisicao);
  }

  apagarDiaEspecial(id: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpoint}/dias-especiais/${id}`);
  }
}
