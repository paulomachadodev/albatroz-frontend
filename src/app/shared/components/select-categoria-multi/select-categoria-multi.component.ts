import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectMultiComponent, ValorSelectMulti } from '../select-multi/select-multi.component';
import { CategoriaService } from '../../services/categoria.service';
import { CategoriaArvoreNo } from '../../models/categoria-arvore.model';

interface OpcaoCategoria {
  valor: string;
  rotulo: string;
}

interface GrupoCategoria {
  label: string;
  items: OpcaoCategoria[];
}

function achatarNo(no: CategoriaArvoreNo, opcoes: OpcaoCategoria[]) {
  opcoes.push({ valor: no.categoriaRaiz, rotulo: no.categoriaRaiz.split(' -> ').join(' > ') });
  no.filhos.forEach(filho => achatarNo(filho, opcoes));
}

function montarGrupos(raizes: CategoriaArvoreNo[]): GrupoCategoria[] {
  return raizes.map(raiz => {
    const opcoes: OpcaoCategoria[] = [];
    achatarNo(raiz, opcoes);
    return { label: raiz.nome, items: opcoes };
  });
}

@Component({
  selector: 'app-select-categoria-multi',
  standalone: true,
  imports: [FormsModule, SelectMultiComponent],
  templateUrl: './select-categoria-multi.component.html',
  host: { class: 'block relative' }
})
export class SelectCategoriaMultiComponent implements OnInit {
  valoresSelecionados = input<string[]>([]);
  placeholder = input<string>('Todas');
  selecionadosChange = output<string[]>();

  grupos = signal<GrupoCategoria[]>([]);
  carregando = signal(true);

  constructor(private categoriaService: CategoriaService) {}

  ngOnInit() {
    this.categoriaService.listarArvore().subscribe({
      next: res => {
        this.grupos.set(montarGrupos(res.dados ?? []));
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false)
    });
  }

  readonly formatarCategoria = (valor: ValorSelectMulti) => String(valor).split(' -> ').join(' > ');

  aoMudar(valores: string[]) {
    this.selecionadosChange.emit(valores);
  }
}
