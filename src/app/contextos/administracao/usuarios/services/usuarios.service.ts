import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado, Paginacao } from '../../../../core/models';
import { ExcecaoHorario, ExcecaoHorarioRequisicao } from '../../../../shared/models/horario-acesso.model';
import { Usuario } from '../models/usuario.model';
import { HorarioAcessoUsuario, HorarioAcessoUsuarioRequisicao } from '../models/horario-acesso-usuario.model';
import { UsuarioCriarRequisicao, UsuarioAtualizarRequisicao, AtribuirPerfisRequisicao, VinculoUsuarioVendedor, UsuarioFiltro } from '../dtos/usuario.dto';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private endpoint = '/v1/usuarios';

  constructor(private api: ApiService) {}

  listar(pagina: number, tamanho: number, filtro: UsuarioFiltro = {}, ordenarPor?: string, direcao?: string): Observable<Resultado<Paginacao<Usuario>>> {
    return this.api.getPaginado<Usuario>(this.endpoint, { pagina, tamanho }, {
      busca: filtro.busca || undefined,
      situacao: filtro.situacao,
      perfilId: filtro.perfilId,
      ordenarPor,
      direcao
    });
  }

  enviarFoto(id: number, arquivo: File): Observable<Resultado<{ fotoUrl: string }>> {
    const formData = new FormData();
    formData.append('arquivo', arquivo);
    return this.api.post<{ fotoUrl: string }>(`${this.endpoint}/${id}/foto`, formData);
  }

  criar(requisicao: UsuarioCriarRequisicao): Observable<Resultado<Usuario>> {
    return this.api.post<Usuario>(this.endpoint, requisicao);
  }

  atualizar(id: number, requisicao: UsuarioAtualizarRequisicao): Observable<Resultado<Usuario>> {
    return this.api.put<Usuario>(`${this.endpoint}/${id}`, requisicao);
  }

  atribuirPerfis(id: number, requisicao: AtribuirPerfisRequisicao): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/perfis`, requisicao);
  }

  listarVinculosComVendedor(): Observable<Resultado<VinculoUsuarioVendedor[]>> {
    return this.api.get<VinculoUsuarioVendedor[]>(`${this.endpoint}/vendedores`);
  }

  definirVendedor(id: number, idVendedor: number | null): Observable<Resultado<void>> {
    return this.api.put<void>(`${this.endpoint}/${id}/vendedor`, { idVendedor });
  }

  reenviarConvite(id: number): Observable<Resultado<void>> {
    return this.api.post<void>(`${this.endpoint}/${id}/reenviar-convite`, {});
  }

  bloquear(id: number): Observable<Resultado<void>> {
    return this.api.post<void>(`${this.endpoint}/${id}/bloquear`, {});
  }

  desbloquear(id: number): Observable<Resultado<void>> {
    return this.api.post<void>(`${this.endpoint}/${id}/desbloquear`, {});
  }

  obterHorarioAcesso(id: number): Observable<Resultado<HorarioAcessoUsuario>> {
    return this.api.get<HorarioAcessoUsuario>(`${this.endpoint}/${id}/horario-acesso`);
  }

  salvarHorarioAcesso(id: number, requisicao: HorarioAcessoUsuarioRequisicao): Observable<Resultado<HorarioAcessoUsuario>> {
    return this.api.put<HorarioAcessoUsuario>(`${this.endpoint}/${id}/horario-acesso`, requisicao);
  }

  criarExcecaoHorario(id: number, requisicao: ExcecaoHorarioRequisicao): Observable<Resultado<ExcecaoHorario>> {
    return this.api.post<ExcecaoHorario>(`${this.endpoint}/${id}/horario-acesso/excecoes`, requisicao);
  }

  atualizarExcecaoHorario(id: number, idExcecao: number, requisicao: ExcecaoHorarioRequisicao): Observable<Resultado<ExcecaoHorario>> {
    return this.api.put<ExcecaoHorario>(`${this.endpoint}/${id}/horario-acesso/excecoes/${idExcecao}`, requisicao);
  }

  apagarExcecaoHorario(id: number, idExcecao: number): Observable<Resultado<void>> {
    return this.api.delete<void>(`${this.endpoint}/${id}/horario-acesso/excecoes/${idExcecao}`);
  }

  liberarHoje(id: number, ate: string): Observable<Resultado<ExcecaoHorario>> {
    return this.api.post<ExcecaoHorario>(`${this.endpoint}/${id}/horario-acesso/liberar-hoje`, { ate });
  }
}
