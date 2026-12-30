import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { ProdutosService } from '../../services/produtos.service';
import { DiagnosticoSeo, ProdutoDiagnosticoSeo } from '../../models/diagnostico-seo.model';
import { ToastService } from '../../../../core/feedback/toast.service';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { ListagemPaginadaComponent } from '../../../../shared/components/listagem-paginada/listagem-paginada.component';
import { BtnIconeComponent } from '../../../../shared/components/btn-icone/btn-icone.component';

const ROTULOS: Record<string, string> = {
  Titulo: 'Título SEO ausente',
  TituloLongo: 'Título SEO acima de 60 caracteres',
  Descricao: 'Descrição SEO ausente',
  DescricaoLonga: 'Descrição SEO acima de 160 caracteres',
  Slug: 'Slug ausente ou inválido',
  Conteudo: 'Sem descrição enriquecida',
  Imagem: 'Sem imagem ativa',
  CategoriaGoogleAusente: 'Categoria Google ausente',
  CategoriaGoogleInvalida: 'Categoria Google fora da taxonomia',
  GtinGoogleAusente: 'GTIN Google a revisar',
  GtinGoogleInvalido: 'GTIN Google inválido'
};

@Component({
  selector: 'app-diagnostico-seo',
  standalone: true,
  imports: [BtnIconeComponent, BreadcrumbComponent, PageHeaderComponent, ListagemPaginadaComponent],
  templateUrl: './diagnostico-seo.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class DiagnosticoSeoComponent implements OnInit {
  private readonly produtos = inject(ProdutosService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private sequencia = 0;

  readonly diagnostico = signal<DiagnosticoSeo | null>(null);
  readonly carregando = signal(false);
  readonly falhou = signal(false);
  readonly tamanho = signal(10);
  readonly pagina = computed(() => this.diagnostico()?.produtos.paginaAtual ?? 1);
  readonly itens = computed(() => this.diagnostico()?.produtos.dados ?? []);
  readonly chave = (item: ProdutoDiagnosticoSeo) => item.id;

  ngOnInit(): void {
    this.carregar();
  }

  carregar(pagina = 1): void {
    const sequencia = ++this.sequencia;
    this.carregando.set(true);
    this.falhou.set(false);
    this.produtos.obterDiagnosticoSeo({ pagina, tamanho: this.tamanho() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: resposta => {
          if (sequencia !== this.sequencia) return;
          if (!resposta.sucesso || !resposta.dados) {
            this.registrarFalha();
            return;
          }
          this.diagnostico.set(resposta.dados);
          this.carregando.set(false);
        },
        error: () => {
          if (sequencia === this.sequencia) this.registrarFalha();
        }
      });
  }

  mudarTamanho(tamanho: number): void {
    this.tamanho.set(tamanho);
    this.carregar();
  }

  rotulo(codigo: string): string {
    return ROTULOS[codigo] ?? codigo;
  }

  private registrarFalha(): void {
    this.carregando.set(false);
    this.falhou.set(true);
    this.toast.erro('Não foi possível carregar o diagnóstico SEO.');
  }
}
