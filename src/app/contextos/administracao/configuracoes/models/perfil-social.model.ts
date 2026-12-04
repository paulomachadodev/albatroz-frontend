export interface PerfilSocialEdicao { plataforma: number; nome: string; identificador: string; ativo: boolean; }
export interface PerfilSocial extends PerfilSocialEdicao { id: number; versao: string; criadoEm: string; atualizadoEm: string; autorizacaoPendente: boolean; contaConectada?: string | null; }
export interface PerfisSociaisLista { habilitado: boolean; itens: PerfilSocial[]; }
export interface MarketingFiltros { redesSociaisHabilitado: boolean; perfis: PerfilSocial[]; redes: string[]; }
export const PLATAFORMAS_SOCIAIS = [{ valor: 1, rotulo: 'Facebook' }, { valor: 2, rotulo: 'Instagram' }, { valor: 3, rotulo: 'TikTok' }, { valor: 4, rotulo: 'WhatsApp' }];
export const FORMATOS_EDITORIAIS = ['Post', 'Carrossel', 'Story', 'Reels', 'Vídeo curto', 'Roteiro'];
export const FORMATOS_POR_REDE: Record<string, string[]> = {
  Facebook: ['Post', 'Carrossel', 'Story', 'Reels', 'Vídeo curto', 'Roteiro'],
  Instagram: ['Post', 'Carrossel', 'Story', 'Reels', 'Vídeo curto', 'Roteiro'],
  TikTok: ['Vídeo curto', 'Roteiro'],
  WhatsApp: ['Post', 'Story', 'Roteiro']
};
