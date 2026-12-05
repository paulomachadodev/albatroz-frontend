export interface TamanhoImagem {
  largura: number;
  altura: number;
}

export interface Recorte {
  zoom: number;
  centroX: number;
  centroY: number;
}

export interface AreaDeRecorte {
  x: number;
  y: number;
  lado: number;
}

export const LADO_DE_SAIDA = 512;
export const LADO_MINIMO_DA_FOTO = 200;
export const LADO_MINIMO_DO_RECORTE = 256;
export const ZOOM_MAXIMO_ABSOLUTO = 4;

const limitar = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor));

export function fotoGrandeOSuficiente(imagem: TamanhoImagem): boolean {
  return Math.min(imagem.largura, imagem.altura) >= LADO_MINIMO_DA_FOTO;
}

export function zoomMaximo(imagem: TamanhoImagem): number {
  return limitar(Math.min(imagem.largura, imagem.altura) / LADO_MINIMO_DO_RECORTE, 1, ZOOM_MAXIMO_ABSOLUTO);
}

export function ajustarRecorte(imagem: TamanhoImagem, recorte: Recorte): Recorte {
  const zoom = limitar(recorte.zoom, 1, zoomMaximo(imagem));
  const metade = Math.min(imagem.largura, imagem.altura) / zoom / 2;
  return {
    zoom,
    centroX: limitar(recorte.centroX, metade, imagem.largura - metade),
    centroY: limitar(recorte.centroY, metade, imagem.altura - metade)
  };
}

export function recorteInicial(imagem: TamanhoImagem): Recorte {
  return { zoom: 1, centroX: imagem.largura / 2, centroY: imagem.altura / 2 };
}

export function areaDeRecorte(imagem: TamanhoImagem, recorte: Recorte): AreaDeRecorte {
  const lado = Math.min(imagem.largura, imagem.altura) / recorte.zoom;
  return { x: recorte.centroX - lado / 2, y: recorte.centroY - lado / 2, lado };
}

export function arrastarRecorte(imagem: TamanhoImagem, recorte: Recorte, deslocamentoX: number, deslocamentoY: number, ladoNaTela: number): Recorte {
  const escala = areaDeRecorte(imagem, recorte).lado / ladoNaTela;
  return ajustarRecorte(imagem, {
    zoom: recorte.zoom,
    centroX: recorte.centroX - deslocamentoX * escala,
    centroY: recorte.centroY - deslocamentoY * escala
  });
}
