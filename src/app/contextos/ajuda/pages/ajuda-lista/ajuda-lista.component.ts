import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { BreadcrumbComponent } from '../../../../shared/components/breadcrumb/breadcrumb.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header/page-header.component';
import { agruparPorArea, artigosPermitidos, buscarArtigos } from '../../artigos/catalogo-ajuda';

@Component({
  selector: 'app-ajuda-lista',
  standalone: true,
  imports: [RouterLink, BreadcrumbComponent, PageHeaderComponent],
  templateUrl: './ajuda-lista.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class AjudaListaComponent {
  private readonly auth = inject(AuthService);

  readonly termo = signal('');
  readonly permitidos = computed(() => artigosPermitidos(chave => this.auth.temPermissao(chave)));
  readonly areas = computed(() => agruparPorArea(buscarArtigos(this.permitidos(), this.termo())));

  procurar(evento: Event): void {
    this.termo.set((evento.target as HTMLInputElement).value);
  }
}
