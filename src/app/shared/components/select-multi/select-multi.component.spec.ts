import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SelectMultiComponent } from './select-multi.component';

@Component({
  standalone: true,
  imports: [FormsModule, SelectMultiComponent],
  template: `<app-select-multi [(ngModel)]="valores" [opcoes]="opcoes" placeholder="Todas" />`
})
class TelaComponent {
  valores: string[] | undefined = ['A', 'B'];
  readonly opcoes = [{ valor: 'A', rotulo: 'Curva A' }, { valor: 'B', rotulo: 'Curva B' }];
}

describe('SelectMultiComponent', () => {
  async function criar() {
    const fixture = TestBed.createComponent(TelaComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const chips = (elemento: HTMLElement) =>
    Array.from(elemento.querySelectorAll('app-chip-selecionado .truncate')).map(chip => chip.textContent?.trim());

  it('mostra um chip por item escolhido', async () => {
    const fixture = await criar();

    expect(chips(fixture.nativeElement)).toEqual(['Curva A', 'Curva B']);
  });

  it('remove o item pelo chip e devolve a lista nova', async () => {
    const fixture = await criar();

    fixture.nativeElement.querySelector('app-chip-selecionado button').click();
    fixture.detectChanges();

    expect(fixture.componentInstance.valores).toEqual(['B']);
    expect(chips(fixture.nativeElement)).toEqual(['Curva B']);
  });

  it('mostra o texto de vazio quando nada está escolhido', async () => {
    const fixture = await criar();

    for (const botao of fixture.nativeElement.querySelectorAll('app-chip-selecionado button')) botao.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(chips(fixture.nativeElement)).toEqual([]);
    expect(fixture.nativeElement.querySelector('p-multiselect').textContent.trim()).toBe('Todas');
  });
});
