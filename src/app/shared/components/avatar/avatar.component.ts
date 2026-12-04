import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    @if (fotoUrl()) {
      <img [src]="fotoUrl()!" [alt]="nome()" class="w-9 h-9 rounded-full object-cover bg-slate-100 dark:bg-slate-800"/>
    } @else {
      <span class="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">{{ iniciais() }}</span>
    }
  `,
  host: { class: 'inline-block shrink-0' }
})
export class AvatarComponent {
  nome = input<string>('');
  fotoUrl = input<string | null | undefined>(null);

  iniciais = computed(() => {
    const partes = this.nome().trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return '?';
    const primeira = partes[0][0];
    const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (primeira + ultima).toUpperCase();
  });
}
