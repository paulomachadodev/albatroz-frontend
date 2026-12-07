import { normalizarBusca } from '../../../layout/sidebar/menu-catalogo';
import { ArtigoAjuda } from '../models/artigo-ajuda.model';
import { ARTIGO_ATENDIMENTOS_WHATSAPP } from './atendimentos-whatsapp.artigo';

export const ARTIGOS_AJUDA: ArtigoAjuda[] = [ARTIGO_ATENDIMENTOS_WHATSAPP];

export interface AreaAjuda {
  nome: string;
  artigos: ArtigoAjuda[];
}

export function encontrarArtigo(slug: string | null | undefined): ArtigoAjuda | undefined {
  return ARTIGOS_AJUDA.find(artigo => artigo.slug === slug);
}

export function artigosPermitidos(temPermissao: (chave: string) => boolean): ArtigoAjuda[] {
  return ARTIGOS_AJUDA.filter(artigo => temPermissao(artigo.permissao));
}

function textoPesquisavel(artigo: ArtigoAjuda): string {
  return normalizarBusca([
    artigo.area,
    artigo.titulo,
    artigo.resumo,
    artigo.paraQueServe,
    ...artigo.bomSaber,
    ...artigo.secoes.flatMap(secao => [
      secao.titulo,
      secao.explicacao ?? '',
      ...secao.passos.flatMap(passo => [passo.texto, passo.detalhe ?? ''])
    ]),
    ...artigo.palavras.flatMap(item => [item.palavra, item.significado]),
    ...artigo.problemas.flatMap(problema => [problema.situacao, problema.oQueFazer])
  ].join(' '));
}

export function buscarArtigos(artigos: ArtigoAjuda[], termo: string): ArtigoAjuda[] {
  const palavras = normalizarBusca(termo).split(/\s+/).filter(Boolean);
  if (!palavras.length) return artigos;
  return artigos.filter(artigo => {
    const texto = textoPesquisavel(artigo);
    return palavras.every(palavra => texto.includes(palavra));
  });
}

export function agruparPorArea(artigos: ArtigoAjuda[]): AreaAjuda[] {
  const nomes = [...new Set(artigos.map(artigo => artigo.area))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return nomes.map(nome => ({ nome, artigos: artigos.filter(artigo => artigo.area === nome) }));
}
