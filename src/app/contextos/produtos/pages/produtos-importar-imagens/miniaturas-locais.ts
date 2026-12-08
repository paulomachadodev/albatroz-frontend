const EXTENSOES_SEM_PREVIA = /\.(tiff?|heic|heif)$/i;

export class MiniaturasLocais {
  private arquivos = new Map<string, File>();
  private enderecos = new Map<string, string>();

  definir(arquivos: File[]) {
    this.liberar();
    this.arquivos = new Map(arquivos.map(arquivo => [arquivo.name, arquivo]));
  }

  endereco(nomeArquivo: string): string | null {
    const existente = this.enderecos.get(nomeArquivo);
    if (existente) return existente;

    const arquivo = this.arquivos.get(nomeArquivo);
    if (!arquivo || EXTENSOES_SEM_PREVIA.test(arquivo.name)) return null;

    const novo = URL.createObjectURL(arquivo);
    this.enderecos.set(nomeArquivo, novo);
    return novo;
  }

  remover(nomeArquivo: string) {
    const endereco = this.enderecos.get(nomeArquivo);
    if (endereco) URL.revokeObjectURL(endereco);
    this.enderecos.delete(nomeArquivo);
    this.arquivos.delete(nomeArquivo);
  }

  manterSomente(nomesArquivos: string[]) {
    const mantidos = new Set(nomesArquivos);
    for (const nomeArquivo of [...this.arquivos.keys()]) {
      if (!mantidos.has(nomeArquivo)) this.remover(nomeArquivo);
    }
  }

  liberar() {
    this.manterSomente([]);
  }
}
