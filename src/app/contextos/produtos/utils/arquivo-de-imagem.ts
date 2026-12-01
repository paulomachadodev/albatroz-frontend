const EXTENSOES_IMAGEM = ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif', 'tif', 'tiff', 'heic'];

export function ehArquivoDeImagem(arquivo: File): boolean {
  if (arquivo.type.startsWith('image/')) return true;
  const extensao = arquivo.name.split('.').pop()?.toLowerCase();
  return !!extensao && EXTENSOES_IMAGEM.includes(extensao);
}
