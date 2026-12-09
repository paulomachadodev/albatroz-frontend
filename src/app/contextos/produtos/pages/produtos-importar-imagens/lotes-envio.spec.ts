import { ARQUIVOS_POR_LOTE, LIMITES_LOTE, LimitesLote, dividirEmLotes } from './lotes-envio';

describe('dividirEmLotes', () => {
  const limites: LimitesLote = { arquivos: 3, bytes: 100, bytesPorRequisicao: 200 };

  const arquivo = (nome: string, tamanho = 1) => new File([new Uint8Array(tamanho)], nome);
  const nomes = (lotes: File[][]) => lotes.map(lote => lote.map(a => a.name));

  it('não separa as fotos de um mesmo código entre blocos', () => {
    const lotes = dividirEmLotes([arquivo('A.jpg'), arquivo('A_2.jpg'), arquivo('B.jpg'), arquivo('B_2.jpg')], new Map(), limites);

    expect(nomes(lotes)).toEqual([['A.jpg', 'A_2.jpg'], ['B.jpg', 'B_2.jpg']]);
  });

  it('junta fotos espalhadas na seleção, sem diferenciar maiúsculas, em ordem de índice', () => {
    const lotes = dividirEmLotes(
      [arquivo('ab_3.jpg'), arquivo('X.png'), arquivo('AB.jpg'), arquivo('Ab_2 (1).webp')], new Map(), limites);

    expect(nomes(lotes)).toEqual([['AB.jpg', 'Ab_2 (1).webp', 'ab_3.jpg'], ['X.png']]);
  });

  it('manda inteiro, em bloco próprio, o grupo que passa do limite de arquivos', () => {
    const lotes = dividirEmLotes(
      [arquivo('X.jpg'), arquivo('A_1.jpg'), arquivo('A_2.jpg'), arquivo('A_3.jpg'), arquivo('A_4.jpg'), arquivo('Y.jpg')],
      new Map(), limites);

    expect(nomes(lotes)).toEqual([['X.jpg'], ['A_1.jpg', 'A_2.jpg', 'A_3.jpg', 'A_4.jpg'], ['Y.jpg']]);
  });

  it('manda inteiro o grupo que passa dos bytes do bloco mas cabe na requisição', () => {
    const lotes = dividirEmLotes([arquivo('X.jpg'), arquivo('A_1.jpg', 90), arquivo('A_2.jpg', 90)], new Map(), limites);

    expect(nomes(lotes)).toEqual([['X.jpg'], ['A_1.jpg', 'A_2.jpg']]);
  });

  it('divide só o grupo que não cabe em uma requisição', () => {
    const lotes = dividirEmLotes(
      [arquivo('A_1.jpg', 90), arquivo('A_2.jpg', 90), arquivo('A_3.jpg', 90)], new Map(), limites);

    expect(nomes(lotes)).toEqual([['A_1.jpg', 'A_2.jpg'], ['A_3.jpg']]);
  });

  it('junta códigos diferentes que a pré-visualização ligou ao mesmo produto', () => {
    const lotes = dividirEmLotes(
      [arquivo('F1.jpg'), arquivo('X.jpg'), arquivo('Y.jpg'), arquivo('F2.jpg')],
      new Map([['F1.jpg', 7], ['F2.jpg', 7]]), limites);

    expect(nomes(lotes)).toEqual([['F1.jpg', 'F2.jpg', 'X.jpg'], ['Y.jpg']]);
  });

  it('mantém pares de fotos do mesmo produto juntos nos limites padrão', () => {
    const arquivos = Array.from({ length: 26 }, (_, produto) => [arquivo(`P${produto}.jpg`), arquivo(`P${produto}_2.jpg`)]).flat();

    expect(dividirEmLotes(arquivos).map(lote => lote.length)).toEqual([50, 2]);
  });

  it('usa lotes de 50 arquivos por padrão', () => {
    const arquivos = Array.from({ length: 120 }, (_, i) => arquivo(`P${i}.jpg`));

    expect(ARQUIVOS_POR_LOTE).toBe(50);
    expect(LIMITES_LOTE.arquivos).toBe(ARQUIVOS_POR_LOTE);
    expect(dividirEmLotes(arquivos).map(lote => lote.length)).toEqual([50, 50, 20]);
  });
});
