import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Resultado, Paginacao } from '../../../../core/models';
import { Usuario } from '../models/usuario.model';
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
}
