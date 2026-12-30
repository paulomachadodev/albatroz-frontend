import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-chip-selecionado',
  standalone: true,
  template: `
    <span class="inline-flex items-center gap-1 pl-2 py-0.5 rounded-md bg-primary/15 dark:bg-primary text-primary dark:text-white text-xs font-semibold max-w-full"
          [class.pr-1]="removivel()" [class.pr-2]="!removivel()" [title]="rotulo()">
      @if (imagem()) { <img [src]="imagem()" alt="" class="h-5 w-5 rounded object-cover" /> }
      <span class="truncate">{{ rotulo() }}</span>
      @if (removivel()) {
        <button type="button" (mousedown)="$event.preventDefault()" (click)="aoRemover($event)" [attr.aria-label]="'Remover ' + rotulo()"
                class="shrink-0 flex hover:text-primary/70 dark:hover:text-white/70">
          <span class="material-symbols-outlined text-sm">close</span>
        </button>
      }
    </span>
  `,
  host: { class: 'inline-flex max-w-full min-w-0' }
})
export class ChipSelecionadoComponent {
  rotulo = input.required<string>();
  imagem = input<string | null | undefined>(null);
  removivel = input(true);
  remover = output<void>();

  aoRemover(evento: Event) {
    evento.stopPropagation();
    this.remover.emit();
  }
}
