import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/http/api.service';
import { Resultado } from '../../../core/models';
import { PainelVendedor } from './painel-vendedor.model';

@Injectable({ providedIn: 'root' })
export class PainelVendedorService {
  constructor(private api: ApiService) {}

  obter(): Observable<Resultado<PainelVendedor>> {
    return this.api.get<PainelVendedor>('/v1/dashboard/meu-desempenho');
  }
}
