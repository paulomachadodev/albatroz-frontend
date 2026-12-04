import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditorFaixasHorarioComponent } from './editor-faixas-horario.component';

describe('EditorFaixasHorarioComponent', () => {
  let fixture: ComponentFixture<EditorFaixasHorarioComponent>;
  let editor: EditorFaixasHorarioComponent;

  beforeEach(() => {
    fixture = TestBed.createComponent(EditorFaixasHorarioComponent);
    editor = fixture.componentInstance;
    fixture.componentRef.setInput('referencia', [{ diasSemana: 62, horaInicio: '08:30', horaFim: '18:30' }]);
    fixture.detectChanges();
  });

  it('adiciona uma faixa em branco', () => {
    editor.adicionar();
    expect(editor.faixas().length).toBe(1);
    expect(editor.faixas()[0]).toEqual({ diasSemana: 0, horaInicio: '', horaFim: '' });
  });

  it('não acusa erro enquanto a faixa nova está em branco', () => {
    editor.adicionar();
    expect(editor.erro()).toBeNull();
  });

  it('preenche o horário da loja ao marcar os dias de uma faixa nova', () => {
    editor.adicionar();
    editor.aoMudarDias(0, 62);
    expect(editor.faixas()[0]).toEqual({ diasSemana: 62, horaInicio: '08:30', horaFim: '18:30' });
  });

  it('mantém o horário já digitado ao trocar os dias', () => {
    editor.faixas.set([{ diasSemana: 2, horaInicio: '10:00', horaFim: '11:00' }]);
    editor.aoMudarDias(0, 62);
    expect(editor.faixas()[0].horaInicio).toBe('10:00');
  });

  it('acusa faixas sobrepostas e remove faixa', () => {
    editor.faixas.set([
      { diasSemana: 2, horaInicio: '08:00', horaFim: '12:00' },
      { diasSemana: 2, horaInicio: '11:00', horaFim: '13:00' }
    ]);
    expect(editor.erro()).toContain('se sobrepõem');
    editor.remover(1);
    expect(editor.faixas().length).toBe(1);
    expect(editor.erro()).toBeNull();
  });

  it('não altera nada quando desabilitado', () => {
    fixture.componentRef.setInput('desabilitado', true);
    editor.adicionar();
    expect(editor.faixas().length).toBe(0);
  });
});
