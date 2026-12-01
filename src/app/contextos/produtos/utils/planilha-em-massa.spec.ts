import * as XLSX from 'xlsx';
import { LinhaDaPlanilhaEmMassa } from '../dtos/produto-resposta.dto';
import { decodificarCsv, dividirEmBlocos, lerPlanilhaEmMassa, montarLinhasDaPlanilha } from './planilha-em-massa';

const produto: LinhaDaPlanilhaEmMassa = {
  codigo: '00123', nome: 'Caneta', tipo: 'Simples', marca: 'Faber', quantidadePorCaixa: 12,
  site: true, google: false, facebook: null, estoque: 4, vendidoEm90Dias: 9, temImagem: true
};

function idaEVolta(linhas: Record<string, string | number>[]) {
  const planilha = XLSX.utils.json_to_sheet(linhas);
  return lerPlanilhaEmMassa(XLSX.utils.sheet_to_json<unknown[]>(planilha, { header: 1, defval: '' }));
}

describe('planilha em massa', () => {
  it('exporta a quantidade por caixa e os demais valores atuais', () => {
    const [linha] = montarLinhasDaPlanilha([produto]);

    expect(linha['QuantidadePorCaixa']).toBe(12);
    expect(linha['Marca']).toBe('Faber');
    expect(linha['Site']).toBe('Sim');
    expect(linha['Google']).toBe('Não');
    expect(linha['Facebook']).toBe('');
  });

  it('o que foi baixado volta igual, com zero a esquerda e o controle da exportacao', () => {
    const leitura = idaEVolta(montarLinhasDaPlanilha([produto]));

    expect(leitura).toEqual({ itens: [{
      codigo: '00123', quantidadePorCaixa: '12', marca: 'Faber', site: 'Sim', google: 'Não', facebook: null,
      controle: '{"caixa":"12","marca":"Faber","site":"Sim","google":"Não","facebook":""}'
    }] });
  });

  it('envia o texto digitado para a API validar', () => {
    const leitura = lerPlanilhaEmMassa([['Codigo', 'QuantidadePorCaixa'], ['8987', '12 un']]);

    expect(leitura).toEqual({ itens: [{ codigo: '8987', quantidadePorCaixa: '12 un', controle: null }] });
  });

  it('recusa planilha sem codigo ou sem coluna editavel', () => {
    expect('erro' in lerPlanilhaEmMassa([['Código', 'Qtd/Caixa'], ['1', 2]])).toBeTrue();
    expect('erro' in lerPlanilhaEmMassa([['Codigo', 'Qtd/Caixa'], ['1', 2]])).toBeTrue();
  });

  it('le CSV salvo pelo Excel sem perder os acentos', () => {
    const ansi = new Uint8Array([78, 227, 111]).buffer;
    const utf8 = new TextEncoder().encode('Não').buffer as ArrayBuffer;

    expect(decodificarCsv(ansi)).toBe('Não');
    expect(decodificarCsv(utf8)).toBe('Não');
  });

  it('divide o envio em blocos', () => {
    expect(dividirEmBlocos([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
