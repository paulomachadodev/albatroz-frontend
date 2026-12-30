import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MultiSelectModule } from 'primeng/multiselect';
import { ChipSelecionadoComponent } from '../chip-selecionado/chip-selecionado.component';

export type ValorSelectMulti = string | number;

const PT_SELECT_MULTI = {
  root: 'relative block w-full',
  label: 'flex flex-wrap items-center gap-1 w-full min-h-[38px] pl-3 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm cursor-pointer',
  dropdown: 'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400',
  overlay: 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg mt-1 z-50 overflow-hidden',
  header: 'p-2 border-b border-slate-100 dark:border-slate-700',
  pcFilter: { root: 'w-full px-3 py-2 bg-slate-100 dark:bg-slate-900 border-none rounded-lg text-sm outline-none' },
  list: 'py-1 max-h-64 overflow-y-auto',
  optionGroup: 'px-3 py-1.5 text-xs font-bold uppercase text-slate-400',
  option: 'px-3 py-1.5 text-sm cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 data-[p-highlight=true]:bg-primary/10 data-[p-highlight=true]:text-primary dark:data-[p-highlight=true]:bg-primary/20 dark:data-[p-highlight=true]:text-white data-[p-highlight=true]:font-semibold data-[p-disabled=true]:opacity-60 data-[p-disabled=true]:cursor-not-allowed',
  pcOptionCheckbox: { root: 'hidden' },
  emptyMessage: 'px-3 py-2 text-sm text-slate-400'
};

@Component({
  selector: 'app-select-multi',
  standalone: true,
  imports: [FormsModule, MultiSelectModule, ChipSelecionadoComponent],
  templateUrl: './select-multi.component.html',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectMultiComponent), multi: true }],
  host: { class: 'block relative min-w-0' }
})
export class SelectMultiComponent implements ControlValueAccessor {
  opcoes = input.required<readonly object[]>();
  campoRotulo = input('rotulo');
  campoValor = input('valor');
  campoDesabilitado = input<string | undefined>(undefined);
  agrupado = input(false);
  comBusca = input(false);
  carregando = input(false);
  placeholder = input('Todas');
  mensagemVazia = input('Nenhuma opção.');
  inputId = input<string | undefined>(undefined);
  formatarValor = input<(valor: ValorSelectMulti) => string>(valor => String(valor));

  valores = signal<ValorSelectMulti[]>([]);
  desabilitado = signal(false);

  readonly pt = PT_SELECT_MULTI;

  private readonly rotulos = computed(() => {
    const itens = this.agrupado()
      ? this.opcoes().flatMap(grupo => (grupo as { items: object[] }).items)
      : this.opcoes();
    return new Map(itens.map(item => {
      const campos = item as Record<string, unknown>;
      return [campos[this.campoValor()], String(campos[this.campoRotulo()])];
    }));
  });

  private aoAlterar: (valores: ValorSelectMulti[]) => void = () => {};
  aoTocar: () => void = () => {};

  rotuloDe(valor: ValorSelectMulti): string {
    return this.rotulos().get(valor) ?? this.formatarValor()(valor);
  }

  selecionar(valores: ValorSelectMulti[] | null) {
    this.valores.set(valores ?? []);
    this.aoAlterar(this.valores());
  }

  remover(valor: ValorSelectMulti) {
    this.selecionar(this.valores().filter(v => v !== valor));
    this.aoTocar();
  }

  writeValue(valores: ValorSelectMulti[] | null | undefined) {
    this.valores.set(valores ?? []);
  }

  registerOnChange(funcao: (valores: ValorSelectMulti[]) => void) {
    this.aoAlterar = funcao;
  }

  registerOnTouched(funcao: () => void) {
    this.aoTocar = funcao;
  }

  setDisabledState(desabilitado: boolean) {
    this.desabilitado.set(desabilitado);
  }
}
