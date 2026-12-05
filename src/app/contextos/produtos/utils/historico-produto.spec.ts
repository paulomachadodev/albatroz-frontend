import { LIMITE_TEXTO_RESUMIDO, formatarDataHoraHistorico, formatarValorHistorico, montarRegistroHistorico } from './historico-produto';
import {
  AlteracaoHistoricoProduto, AreaHistoricoProduto, GrupoHistoricoProduto, OperacaoHistoricoProduto, RegistroHistoricoProduto
} from '../models/historico-produto.model';

function alteracao(parcial: Partial<AlteracaoHistoricoProduto>): AlteracaoHistoricoProduto {
  return { grupo: GrupoHistoricoProduto.Produto, chave: 0, item: null, campo: 'marca', rotulo: 'Marca', antes: null, depois: null, ...parcial };
}

function registro(alteracoes: AlteracaoHistoricoProduto[], parcial: Partial<RegistroHistoricoProduto> = {}): RegistroHistoricoProduto {
  return {
    id: 7, criadoEm: '2026-12-05T12:00:00+00:00', nomeUsuario: 'Maria', area: AreaHistoricoProduto.Fotos,
    operacao: OperacaoHistoricoProduto.Alteracao, uidOperacao: 'abc', alteracoes, ...parcial
  };
}

describe('formatarValorHistorico', () => {
  it('mostra traço para valor nulo, vazio ou lista vazia', () => {
    expect(formatarValorHistorico('marca', null)).toBe('—');
    expect(formatarValorHistorico('marca', '  ')).toBe('—');
    expect(formatarValorHistorico('tag', '[]')).toBe('—');
  });

  it('traduz verdadeiro e falso', () => {
    expect(formatarValorHistorico('qualquer', 'true')).toBe('Sim');
    expect(formatarValorHistorico('qualquer', 'false')).toBe('Não');
  });

  it('traduz 1 e 0 somente nos campos booleanos', () => {
    for (const campo of ['disponivel_site', 'bloqueado_meta', 'principal', 'ativo']) {
      expect(formatarValorHistorico(campo, '1')).toBe('Sim');
      expect(formatarValorHistorico(campo, '0')).toBe('Não');
    }
    expect(formatarValorHistorico('quantidade_por_caixa', '1')).toBe('1');
    expect(formatarValorHistorico('indice', '0')).toBe('0');
  });

  it('separa os itens de uma lista por vírgula', () => {
    expect(formatarValorHistorico('tag', '["escola", "caderno"]')).toBe('escola, caderno');
  });

  it('mantem o texto que apenas parece uma lista', () => {
    expect(formatarValorHistorico('seo_title', '[Oferta] Caderno')).toBe('[Oferta] Caderno');
  });

  it('mostra alíquotas com vírgula decimal', () => {
    expect(formatarValorHistorico('trib_aliquota_icms', '18')).toBe('18,00');
    expect(formatarValorHistorico('trib_aliquota_pis', '1.6500')).toBe('1,65');
    expect(formatarValorHistorico('trib_aliquota_cofins', '7.6543')).toBe('7,6543');
    expect(formatarValorHistorico('trib_aliquota_icms', null)).toBe('—');
    expect(formatarValorHistorico('trib_aliquota_icms', 'isento')).toBe('isento');
  });

  it('traduz a situação e mantém código desconhecido', () => {
    expect(formatarValorHistorico('situacao', 'A')).toBe('Ativo');
    expect(formatarValorHistorico('situacao', 'I')).toBe('Inativo');
    expect(formatarValorHistorico('situacao', 'E')).toBe('Excluído');
    expect(formatarValorHistorico('situacao', 'X')).toBe('X');
  });
});

describe('formatarDataHoraHistorico', () => {
  it('mostra o horário de Brasília independente do fuso do navegador', () => {
    expect(formatarDataHoraHistorico('2026-12-05T12:07:00+00:00')).toBe('05/12/2026 09:07');
    expect(formatarDataHoraHistorico('2026-01-01T03:00:00Z')).toBe('01/01/2026 00:00');
    expect(formatarDataHoraHistorico('2026-01-01T02:59:00Z')).toBe('31/12/2025 23:59');
  });

  it('mostra traço para data inválida', () => {
    expect(formatarDataHoraHistorico('')).toBe('—');
  });
});

describe('montarRegistroHistorico', () => {
  const foto = (campo: string, antes: string | null, depois: string | null, item = 'a.jpg', chave = 1) =>
    alteracao({ grupo: GrupoHistoricoProduto.Foto, chave, item, campo, rotulo: campo, antes, depois });

  it('mostra miniatura na foto incluída e somente o arquivo na foto removida', () => {
    const exibido = montarRegistroHistorico(registro([
      foto('ativo', null, '1'), foto('url', null, 'https://cdn/a.jpg'),
      foto('indice', '2', null, 'b.jpg', 2), foto('url', 'https://cdn/b.jpg', null, 'b.jpg', 2)
    ]));
    expect(exibido.itens).toEqual([
      { chave: '7:5:1', titulo: 'Foto incluída', arquivo: null, urlFoto: 'https://cdn/a.jpg', campos: [] },
      { chave: '7:5:2', titulo: 'Foto removida', arquivo: 'b.jpg', urlFoto: null, campos: [] }
    ]);
  });

  it('lista os campos de foto que só mudou de posição', () => {
    const exibido = montarRegistroHistorico(registro([foto('indice', '2', '1')]));
    expect(exibido.itens[0].titulo).toBe('Foto a.jpg');
    expect(exibido.itens[0].campos[0].depois.texto).toBe('1');
  });

  it('trata o campo url como imagem', () => {
    const exibido = montarRegistroHistorico(registro([foto('url', 'https://cdn/a.jpg', 'https://cdn/c.jpg')]));
    const campo = exibido.itens[0].campos[0];
    expect(campo.imagem).toBeTrue();
    expect(campo.antes.url).toBe('https://cdn/a.jpg');
    expect(campo.depois.url).toBe('https://cdn/c.jpg');
  });

  it('separa itens de mesmo nome pela chave, com chaves de expandir distintas', () => {
    const fornecedor = (chave: number) =>
      alteracao({ grupo: GrupoHistoricoProduto.Fornecedor, chave, item: 'Alfa', campo: 'principal', antes: '0', depois: '1' });
    const itens = montarRegistroHistorico(registro([fornecedor(3), fornecedor(4)])).itens;
    expect(itens.map(item => item.titulo)).toEqual(['Alfa', 'Alfa']);
    expect(new Set(itens.map(item => item.chave)).size).toBe(2);
    expect(new Set(itens.map(item => item.campos[0].chave)).size).toBe(2);
  });

  it('resume somente textos longos', () => {
    const longo = 'a'.repeat(LIMITE_TEXTO_RESUMIDO + 1);
    const campo = montarRegistroHistorico(registro([alteracao({ antes: 'curto', depois: longo })])).itens[0].campos[0];
    expect(campo.antes.resumo).toBeNull();
    expect(campo.depois.resumo?.length).toBe(LIMITE_TEXTO_RESUMIDO + 1);
    expect(campo.depois.texto).toBe(longo);
  });

  it('resume sem quebrar emoji ao meio', () => {
    const noLimite = '😀'.repeat(LIMITE_TEXTO_RESUMIDO);
    const campo = montarRegistroHistorico(registro([alteracao({ antes: noLimite, depois: `a${noLimite}` })])).itens[0].campos[0];
    expect(campo.antes.resumo).toBeNull();
    expect(campo.depois.resumo).toBe(`a${'😀'.repeat(LIMITE_TEXTO_RESUMIDO - 1)}…`);
  });

  it('traduz a área e identifica o desfazer pelos enums numéricos', () => {
    const exibido = montarRegistroHistorico(registro([], { area: AreaHistoricoProduto.AcaoEmMassa, operacao: OperacaoHistoricoProduto.Desfazer }));
    expect(exibido.area).toBe('Ação em massa');
    expect(exibido.desfeito).toBeTrue();
  });
});
