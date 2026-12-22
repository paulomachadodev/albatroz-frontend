import { Injectable } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Resultado } from '../models/resultado.model';
import { ParametrosPaginacao, Paginacao } from '../models/paginacao.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  get<T>(path: string, params?: any, context?: HttpContext): Observable<Resultado<T>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach(key => {
        const valor = params[key];
        if (valor == null) return;
        if (Array.isArray(valor)) {
          valor.forEach(item => { httpParams = httpParams.append(key, item); });
        } else {
          httpParams = httpParams.set(key, valor);
        }
      });
    }
    return this.http.get<Resultado<T>>(`${this.baseUrl}${path}`, { params: httpParams, context });
  }

  post<T>(path: string, body: any): Observable<Resultado<T>> {
    return this.http.post<Resultado<T>>(`${this.baseUrl}${path}`, body);
  }

  put<T>(path: string, body: any): Observable<Resultado<T>> {
    return this.http.put<Resultado<T>>(`${this.baseUrl}${path}`, body);
  }

  patch<T>(path: string, body: any): Observable<Resultado<T>> {
    return this.http.patch<Resultado<T>>(`${this.baseUrl}${path}`, body);
  }

  delete<T>(path: string): Observable<Resultado<T>> {
    return this.http.delete<Resultado<T>>(`${this.baseUrl}${path}`);
  }

  getBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${path}`, { responseType: 'blob' });
  }

  getPaginado<T>(
    path: string,
    paginacao: ParametrosPaginacao,
    filtros?: any,
    context?: HttpContext
  ): Observable<Resultado<Paginacao<T>>> {
    let params = {
      pagina: paginacao.pagina,
      tamanho: paginacao.tamanho,
      ...(paginacao.ordenacao && { ordenacao: paginacao.ordenacao }),
      ...(paginacao.direcao && { direcao: paginacao.direcao }),
      ...filtros
    };
    return this.get<Paginacao<T>>(path, params, context);
  }
}
