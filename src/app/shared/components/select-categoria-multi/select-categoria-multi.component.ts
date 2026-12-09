import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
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

const PT_SELECT_CATEGORIA_MULTI = {
  root: 'relative block w-full',
  label: 'flex flex-wrap items-center gap-1 w-full min-h-[38px] pl-3 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm cursor-pointer',
  dropdown: 'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400',
  overlay: 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg mt-1 z-50 overflow-hidden',
  header: 'p-2 border-b border-slate-100 dark:border-slate-700',
  pcFilter: { root: 'w-full px-3 py-2 bg-slate-100 dark:bg-slate-900 border-none rounded-lg text-sm outline-none' },
  list: 'py-1 max-h-64 overflow-y-auto',
  optionGroup: 'px-3 py-1.5 text-xs font-bold uppercase text-slate-400',
  option: 'px-3 py-1.5 text-sm cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 data-[p-highlight=true]:bg-primary/10 data-[p-highlight=true]:text-primary dark:data-[p-highlight=true]:bg-primary/20 dark:data-[p-highlight=true]:text-white data-[p-highlight=true]:font-semibold',
  pcOptionCheckbox: { root: 'hidden' },
  emptyMessage: 'px-3 py-2 text-sm text-slate-400'
};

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
  imports: [FormsModule, MultiSelectModule],
  templateUrl: './select-categoria-multi.component.html',
  host: { class: 'block relative' }
})
export class SelectCategoriaMultiComponent implements OnInit {
  valoresSelecionados = input<string[]>([]);
  placeholder = input<string>('Todas');
  selecionadosChange = output<string[]>();

  grupos = signal<GrupoCategoria[]>([]);
  carregando = signal(true);

  readonly ptSelectCategoria = PT_SELECT_CATEGORIA_MULTI;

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

  rotuloDe(valor: string): string {
    return valor.split(' -> ').join(' > ');
  }

  remover(valor: string, evento: Event) {
    evento.stopPropagation();
    this.selecionadosChange.emit(this.valoresSelecionados().filter(v => v !== valor));
  }

  aoMudar(valores: string[]) {
    this.selecionadosChange.emit(valores);
  }
}
