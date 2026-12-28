import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ToastService } from '../../../core/feedback/toast.service';
import { AgenteSecoesComponent } from './pages/configuracoes-pagina/agente-secoes.component';
import { ABAS_AGENTE, MAXIMO_AVISOS, SECAO, secaoDaAba } from './models/agente-secoes.model';
import { descreverEspera } from './models/agente-atendimento.model';
import { AgenteAtendimentoService } from './services/agente-atendimento.service';

describe('agente de atendimento IA', () => {
  it('explica a espera em segundos e em minutos', () => {
    expect(descreverEspera(0)).toBe('A Albia responde assim que a mensagem chega.');
    expect(descreverEspera(30)).toContain('30 segundos');
    expect(descreverEspera(60)).toContain('1 min depois');
    expect(descreverEspera(90)).toContain('1 min e 30 s');
  });

  it('tem a aba Avisos ligada à seção 6', () => {
    expect(ABAS_AGENTE.some(aba => aba.id === 'avisos' && aba.titulo === 'Avisos')).toBeTrue();
    expect(SECAO.avisos).toBe(6);
    expect(secaoDaAba('avisos')).toBe('avisos');
  });
});

describe('aba Avisos do agente', () => {
  const resposta = (avisos: { texto: string; ativo: boolean }[]) => ({
    sucesso: true,
    dados: {
      instrucoes: null, loja: null, arquivos: null, encerramento: null, protecoes: null,
      avisos: { conteudo: { avisos }, versao: 'v1', atualizadoEm: '2026-12-12T10:00:00Z' }
    }
  });

  function montar(avisos: { texto: string; ativo: boolean }[]) {
    const service = jasmine.createSpyObj('AgenteAtendimentoService', ['obterSecoes', 'salvarSecao']);
    service.obterSecoes.and.returnValue(of(resposta(avisos)));
    const toast = jasmine.createSpyObj('ToastService', ['erro', 'erroServidor', 'sucesso']);
    TestBed.configureTestingModule({
      imports: [AgenteSecoesComponent],
      providers: [{ provide: AgenteAtendimentoService, useValue: service }, { provide: ToastService, useValue: toast }]
    });
    const fixture = TestBed.createComponent(AgenteSecoesComponent);
    fixture.componentRef.setInput('aba', 'avisos');
    fixture.componentRef.setInput('podeEditar', true);
    fixture.detectChanges();
    return { fixture, componente: fixture.componentInstance, service, toast };
  }

  it('conta avisos ligados e respeita o limite', () => {
    const { componente } = montar([{ texto: 'A', ativo: true }, { texto: 'B', ativo: false }]);
    expect(componente.avisosAtivos()).toBe(1);
    for (let i = 0; i < MAXIMO_AVISOS + 5; i++) componente.adicionarAviso();
    expect(componente.avisos!.avisos.length).toBe(MAXIMO_AVISOS);
  });

  it('não salva aviso vazio', () => {
    const { componente, service, toast } = montar([]);
    componente.adicionarAviso();
    componente.salvar();
    expect(toast.erro).toHaveBeenCalled();
    expect(service.salvarSecao).not.toHaveBeenCalled();
  });

  it('salva na seção 6 com a versão esperada', () => {
    const { componente, service } = montar([{ texto: ' Sem papel de arroz ', ativo: true }]);
    service.salvarSecao.and.returnValue(of(resposta([{ texto: 'Sem papel de arroz', ativo: true }])));
    componente.salvar();
    expect(service.salvarSecao).toHaveBeenCalledWith(6, { conteudo: { avisos: [{ texto: 'Sem papel de arroz', ativo: true }] }, versaoEsperada: 'v1' });
  });
});

describe('mensagem de lista já em cotação', () => {
  function montar(listaJaEmCotacao?: string | null) {
    const service = jasmine.createSpyObj('AgenteAtendimentoService', ['obterSecoes', 'salvarSecao']);
    service.obterSecoes.and.returnValue(of({
      sucesso: true,
      dados: {
        instrucoes: null, loja: null, encerramento: null, protecoes: null, avisos: null,
        arquivos: {
          conteudo: { respostasCotar: [], respostasImprimir: [], mesesAltaTemporada: [], listaJaEmCotacao },
          versao: 'v1', atualizadoEm: '2026-12-28T10:00:00Z'
        }
      }
    }));
    TestBed.configureTestingModule({
      imports: [AgenteSecoesComponent],
      providers: [
        { provide: AgenteAtendimentoService, useValue: service },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['erro', 'erroServidor', 'sucesso']) }
      ]
    });
    const fixture = TestBed.createComponent(AgenteSecoesComponent);
    fixture.componentRef.setInput('aba', 'arquivos');
    fixture.componentRef.setInput('podeEditar', true);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('grava null quando o campo está vazio, só com espaços ou ausente', () => {
    const componente = montar();
    for (const valor of [undefined, null, '', '   ']) {
      componente.arquivos!.listaJaEmCotacao = valor;
      expect(componente.conteudoParaGravar('arquivos')).toEqual(jasmine.objectContaining({ listaJaEmCotacao: null }));
    }
  });

  it('grava o texto preenchido', () => {
    const componente = montar('Sua lista já está em cotação.');
    expect(componente.conteudoParaGravar('arquivos')).toEqual(jasmine.objectContaining({ listaJaEmCotacao: 'Sua lista já está em cotação.' }));
  });
});
