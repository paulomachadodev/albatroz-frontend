export interface PrintAjuda {
  arquivo: string;
  largura: number;
  altura: number;
}

export interface PassoAjuda {
  texto: string;
  detalhe?: string;
  print: PrintAjuda;
  descricaoDaImagem: string;
}

export interface SecaoAjuda {
  id: string;
  titulo: string;
  explicacao?: string;
  passos: PassoAjuda[];
}

export interface PalavraAjuda {
  palavra: string;
  significado: string;
}

export interface ProblemaAjuda {
  situacao: string;
  oQueFazer: string;
}

export interface ArtigoAjuda {
  slug: string;
  area: string;
  titulo: string;
  resumo: string;
  permissao: string;
  paraQueServe: string;
  tela: { rota: string; rotuloDoBotao: string };
  bomSaber: string[];
  secoes: SecaoAjuda[];
  palavras: PalavraAjuda[];
  problemas: ProblemaAjuda[];
}
