import { ARTIGOS_AJUDA, agruparPorArea, artigosPermitidos, buscarArtigos, encontrarArtigo } from './catalogo-ajuda';

describe('Catálogo da Ajuda', () => {
  it('só mostra o artigo a quem tem acesso à tela explicada', () => {
    expect(artigosPermitidos(() => false)).toEqual([]);
    expect(artigosPermitidos(chave => chave === 'atendimento:ler').map(a => a.slug)).toEqual(['atendimentos-whatsapp']);
  });

  it('busca sem depender de acentos ou maiúsculas', () => {
    expect(buscarArtigos(ARTIGOS_AJUDA, 'IMPRESSAO').length).toBe(1);
    expect(buscarArtigos(ARTIGOS_AJUDA, 'palavra inexistente xyz')).toEqual([]);
    expect(buscarArtigos(ARTIGOS_AJUDA, '   ')).toEqual(ARTIGOS_AJUDA);
  });

  it('agrupa por área e encontra pelo endereço', () => {
    expect(agruparPorArea(ARTIGOS_AJUDA).map(a => a.nome)).toEqual(['Atendimento']);
    expect(encontrarArtigo('atendimentos-whatsapp')?.permissao).toBe('atendimento:ler');
    expect(encontrarArtigo('nao-existe')).toBeUndefined();
  });

  it('tem imagem com tamanho e descrição em todos os passos', () => {
    const passos = ARTIGOS_AJUDA.flatMap(a => a.secoes).flatMap(s => s.passos);
    expect(passos.every(p => p.print.arquivo.endsWith('.webp') && p.print.largura > 0 && p.print.altura > 0)).toBeTrue();
    expect(passos.every(p => p.descricaoDaImagem.length > 10)).toBeTrue();
  });
});
