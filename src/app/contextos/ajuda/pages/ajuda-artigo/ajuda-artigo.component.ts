import { Component, computed, inject, viewChild, ElementRef } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { encontrarArtigo } from '../../artigos/catalogo-ajuda';

@Component({
  selector: 'app-ajuda-artigo',
  standalone: true,
  imports: [RouterLink, BreadcrumbComponent, PageHeaderComponent],
  templateUrl: './ajuda-artigo.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class AjudaArtigoComponent {
  private readonly parametros = toSignal(inject(ActivatedRoute).paramMap);
  private readonly conteudo = viewChild<ElementRef<HTMLElement>>('conteudo');

  readonly artigo = computed(() => encontrarArtigo(this.parametros()?.get('slug')));

  irPara(idDaSecao: string): void {
    const secao = this.conteudo()?.nativeElement.querySelector<HTMLElement>(`#secao-${idDaSecao}`);
    secao?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    secao?.focus({ preventScroll: true });
  }
}
