import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import { Resultado } from '../../core/models';

export type GranularidadeDashboard = 'dia' | 'mes' | 'ano';

export interface SeriePonto {
  chave: string;
  valor: number;
}

export interface VendaRecente {
  numero: string;
  cliente: string;
  valor: number;
  data: string;
  vendedor?: string;
}

export interface MetaMensal {
  valorMeta: number;
  origemMeta: string;
  faturamentoAtual: number;
  percentualAtingido: number;
  faturamentoProjetado: number;
  pedidosAtuais: number;
  pedidosProjetados: number;
  ticketMedioReal: number;
  ticketMedioNecessario: number;
}

export interface MetaVendedor {
  idVendedor: string | null;
  nome: string;
  pedidos: number;
  valor: number;
  ticketMedio: number;
  valorMeta: number | null;
  percentualAtingido: number | null;
  semVendedor: boolean;
  percentualVsMesAnterior: number | null;
}

export interface FormaPagamento {
  forma: string;
  quantidade: number;
  valor: number;
  ticketMedio: number;
}

export interface CurvaAbcResumo {
  skusCurvaAValor: number;
  skusCurvaBValor: number;
  skusCurvaCValor: number;
  skusCurvaAQuantidade: number;
  skusCurvaBQuantidade: number;
  skusCurvaCQuantidade: number;
}

export interface ListasEmConferenciaResumo {
  total: number;
  comPrecoAlterado: number;
  comSemEstoque: number;
  comPendenciaIa: number;
  diasMaisAntiga: number;
}

export interface ListasLiberadasComAvisoResumo {
  comTrocarSimilar: number;
  comItensFaltantes: number;
  faltantesJaChegaram: number;
}

export interface ContasAPagarResumo {
  valorVencido: number;
  quantidadeVencidas: number;
  valorVenceHoje: number;
  quantidadeVenceHoje: number;
}

export interface CategoriaVenda {
  categoria: string;
  valor: number;
}

export interface ContagemEstoqueResumo {
  contadosHoje: number;
  metaDiaria: number;
  percentualAtingido: number;
  contadosSemana: number;
  metaSemanal: number;
  contadosMes: number;
  metaMensal: number;
}

export interface MelhorDiaSemana {
  nomeDia: string;
  valorTotal: number;
  qtdPedidos: number;
}

export interface DashboardResumo {
  faturamentoMes: number;
  faturamentoMesAnterior: number;
  pedidosMes: number;
  pedidosMesAnterior: number;
  ticketMedioMes: number;
  produtosEstoqueCritico: number;
  serieAtual: SeriePonto[];
  seriePeriodoAnterior: SeriePonto[];
  ultimasVendas: VendaRecente[];
  meta: MetaMensal;
  metaPorVendedor: MetaVendedor[];
  vendasPorFormaPagamento: FormaPagamento[];
  curvaAbc: CurvaAbcResumo;
  contasAPagar: ContasAPagarResumo;
  vendasPorCategoria: CategoriaVenda[];
  contagemEstoque: ContagemEstoqueResumo;
  melhoresDiasSemana: MelhorDiaSemana[];
  listasEmConferencia: ListasEmConferenciaResumo;
  listasLiberadasComAviso: ListasLiberadasComAvisoResumo;
}

export type PeriodoResumo = 'dia' | 'semana' | 'mes' | 'ano';

export interface TotaisPeriodo {
  faturamento: number;
  pedidos: number;
  ticketMedio: number;
}

export interface ResumoPeriodo {
  periodo: string;
  inicioAtual: string;
  fimAtual: string;
  inicioAnoPassado: string;
  fimAnoPassado: string;
  atual: TotaisPeriodo;
  anoPassado: TotaisPeriodo;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private endpoint = '/v1/dashboard';

  constructor(private api: ApiService) {}

  obter(granularidade: GranularidadeDashboard): Observable<Resultado<DashboardResumo>> {
    return this.api.get<DashboardResumo>(this.endpoint, { granularidade });
  }

  obterResumoPeriodo(periodo: PeriodoResumo): Observable<Resultado<ResumoPeriodo>> {
    return this.api.get<ResumoPeriodo>(`${this.endpoint}/resumo-periodo`, { periodo });
  }
}
