export interface Permissao {
  id: number;
  recurso: string;
  acao: string;
  descricao: string;
  grupo?: string;
  rotulo?: string;
  ordem: number;
}

export interface Perfil {
  id: number;
  nome: string;
  descricao?: string;
  permissoes: Permissao[];
}
