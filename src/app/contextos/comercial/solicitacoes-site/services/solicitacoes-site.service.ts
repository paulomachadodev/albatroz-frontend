import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { ApiService } from '../../../../core/http/api.service';
import { Paginacao } from '../../../../core/models/paginacao.model';
import {
  ContagemNovosSolicitacoesSite, EnvioAvisoSeparadoWhatsapp, FiltroSolicitacoesSite, ModeloAvisoSeparadoWhatsapp, SituacaoSolicitacaoSite, SolicitacaoSiteDetalhe, SolicitacaoSiteResumo, VendedorSolicitacaoSite
} from '../models/solicitacao-site.model';

export interface EstadoListaSolicitacoesSite {
  filtro: FiltroSolicitacoesSite;
  pagina: number;
  tamanhoPagina: number;
}

@Injectable({ providedIn: 'root' })
export class SolicitacoesSiteService {
  private readonly api = inject(ApiService);
  private readonly base = '/v1/comercial/solicitacoes-site';
  readonly novos = signal(0);
  estadoLista: EstadoListaSolicitacoesSite | null = null;

  listar(pagina: number, tamanho: number, filtro: FiltroSolicitacoesSite): Observable<Paginacao<SolicitacaoSiteResumo>> {
    return this.api.getPaginado(this.base, { pagina, tamanho }, filtro) as unknown as Observable<Paginacao<SolicitacaoSiteResumo>>;
  }

  contarNovos(): Observable<number> {
    return (this.api.get(`${this.base}/novos`) as unknown as Observable<ContagemNovosSolicitacoesSite>).pipe(
      map(resposta => resposta?.total ?? 0),
      tap(total => this.novos.set(total))
    );
  }

  obter(id: number): Observable<SolicitacaoSiteDetalhe> {
    return this.api.get(`${this.base}/${id}`) as unknown as Observable<SolicitacaoSiteDetalhe>;
  }

  listarVendedores(): Observable<VendedorSolicitacaoSite[]> {
    return this.api.get(`${this.base}/vendedores`) as unknown as Observable<VendedorSolicitacaoSite[]>;
  }

  definirVendedor(id: number, idVendedor: number | null): Observable<unknown> {
    return this.api.put(`${this.base}/${id}/vendedor`, { idVendedor });
  }

  baixarPdf(id: number): Observable<Blob> {
    return this.api.getBlob(`${this.base}/${id}/pdf`);
  }

  mudarSituacao(id: number, situacao: SituacaoSolicitacaoSite, observacao: string | null): Observable<unknown> {
    return this.api.put(`${this.base}/${id}/situacao`, { situacao, observacao });
  }

  anotar(id: number, observacao: string | null): Observable<unknown> {
    return this.api.put(`${this.base}/${id}/observacao`, { observacao });
  }

  obterModeloAvisoWhatsapp(id: number): Observable<ModeloAvisoSeparadoWhatsapp> {
    return this.api.get(`${this.base}/${id}/whatsapp/modelo`) as unknown as Observable<ModeloAvisoSeparadoWhatsapp>;
  }

  enviarAvisoWhatsapp(id: number, requisicao: EnvioAvisoSeparadoWhatsapp): Observable<unknown> {
    return this.api.post(`${this.base}/${id}/whatsapp`, requisicao);
  }
}
