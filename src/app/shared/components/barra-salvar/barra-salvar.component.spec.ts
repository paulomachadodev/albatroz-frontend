import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BarraSalvarComponent } from './barra-salvar.component';

@Component({
  standalone: true,
  imports: [BarraSalvarComponent],
  template: `<app-barra-salvar [alterado]="alterado()" [salvando]="salvando()" [podeEditar]="podeEditar()" [comDescartar]="true" (salvar)="salvos = salvos + 1" (descartar)="descartes = descartes + 1" />`
})
class HospedeiroComponent {
  readonly alterado = signal(false);
  readonly salvando = signal(false);
  readonly podeEditar = signal(true);
  salvos = 0;
  descartes = 0;
}

describe('BarraSalvarComponent', () => {
  function criar() {
    const fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.detectChanges();
    return fixture;
  }

  const texto = (fixture: ReturnType<typeof criar>) => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const botoes = (fixture: ReturnType<typeof criar>) => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));

  it('mostra tudo salvo e esconde descartar quando limpo', () => {
    const fixture = criar();
    expect(texto(fixture)).toContain('Tudo salvo');
    expect(botoes(fixture).map(b => b.textContent?.trim())).toEqual(['Salvar']);
  });

  it('avisa alterações não salvas e permite descartar e salvar', () => {
    const fixture = criar();
    fixture.componentInstance.alterado.set(true);
    fixture.detectChanges();
    expect(texto(fixture)).toContain('Alterações não salvas');
    const [descartar, salvar] = botoes(fixture);
    descartar.click();
    salvar.click();
    expect(fixture.componentInstance.descartes).toBe(1);
    expect(fixture.componentInstance.salvos).toBe(1);
  });

  it('desabilita e mostra Salvando enquanto grava', () => {
    const fixture = criar();
    fixture.componentInstance.salvando.set(true);
    fixture.detectChanges();
    const salvar = botoes(fixture).find(b => b.textContent?.includes('Salvando'));
    expect(salvar?.disabled).toBeTrue();
  });

  it('não aparece sem permissão de edição', () => {
    const fixture = criar();
    fixture.componentInstance.podeEditar.set(false);
    fixture.detectChanges();
    expect(botoes(fixture).length).toBe(0);
  });
});
