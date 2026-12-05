import { AreaDeRecorte, TamanhoImagem, ajustarRecorte, areaDeRecorte, arrastarRecorte, fotoGrandeOSuficiente, recorteInicial, zoomMaximo } from './recorte-foto.util';

describe('limites do recorte de foto', () => {
  const paisagem = { largura: 1600, altura: 800 };

  const dentroDaImagem = (imagem: TamanhoImagem, area: AreaDeRecorte) => {
    expect(area.x).toBeGreaterThanOrEqual(0);
    expect(area.y).toBeGreaterThanOrEqual(0);
    expect(area.x + area.lado).toBeLessThanOrEqual(imagem.largura + 0.001);
    expect(area.y + area.lado).toBeLessThanOrEqual(imagem.altura + 0.001);
  };

  it('comeca centralizado cobrindo o menor lado', () => {
    expect(areaDeRecorte(paisagem, recorteInicial(paisagem))).toEqual({ x: 400, y: 0, lado: 800 });
  });

  it('nunca deixa o zoom abaixo de cobrir o circulo nem acima do limite de qualidade', () => {
    expect(ajustarRecorte(paisagem, { zoom: 0.2, centroX: 800, centroY: 400 }).zoom).toBe(1);
    expect(ajustarRecorte(paisagem, { zoom: 50, centroX: 800, centroY: 400 }).zoom).toBe(800 / 256);
    expect(zoomMaximo({ largura: 6000, altura: 4000 })).toBe(4);
    expect(zoomMaximo({ largura: 220, altura: 220 })).toBe(1);
  });

  it('nao deixa borda vazia ao arrastar para qualquer lado', () => {
    for (const [dx, dy] of [[9999, 9999], [-9999, -9999], [9999, -9999], [-9999, 9999]]) {
      const recorte = arrastarRecorte(paisagem, { zoom: 2, centroX: 800, centroY: 400 }, dx, dy, 280);
      dentroDaImagem(paisagem, areaDeRecorte(paisagem, recorte));
    }
  });

  it('arrastar para a direita mostra o que esta a esquerda na foto', () => {
    const recorte = arrastarRecorte(paisagem, recorteInicial(paisagem), 28, 0, 280);

    expect(recorte.centroX).toBe(720);
    expect(recorte.centroY).toBe(400);
  });

  it('reenquadra ao reduzir o zoom perto da borda', () => {
    const recorte = ajustarRecorte(paisagem, { zoom: 1, centroX: 1500, centroY: 700 });

    expect(areaDeRecorte(paisagem, recorte)).toEqual({ x: 800, y: 0, lado: 800 });
  });

  it('recusa foto com algum lado menor que o minimo', () => {
    expect(fotoGrandeOSuficiente({ largura: 199, altura: 900 })).toBeFalse();
    expect(fotoGrandeOSuficiente({ largura: 200, altura: 200 })).toBeTrue();
  });
});
