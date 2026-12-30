import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../src/app', import.meta.url));
const COMPONENTE_MULTI = 'select-multi.component.html';
const LARGURAS = [
  { nome: 'celular', colunas: 2, prefixos: [''] },
  { nome: 'tela média', colunas: 6, prefixos: ['', 'sm:'] },
  { nome: 'desktop', colunas: 12, prefixos: ['', 'sm:', 'lg:'] }
];

function arquivosHtml(pasta) {
  return readdirSync(pasta).flatMap(nome => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? arquivosHtml(caminho) : caminho.endsWith('.html') ? [caminho] : [];
  });
}

function fimDoElemento(texto, inicio) {
  const tag = /^<([a-z][\w-]*)/.exec(texto.slice(inicio))[1];
  const marcas = new RegExp(`<${tag}\\b[^>]*?(/?)>|</${tag}>`, 'g');
  marcas.lastIndex = inicio;
  let nivel = 0;
  let marca;
  while ((marca = marcas.exec(texto)) !== null) {
    if (marca[0].startsWith('</')) nivel--;
    else if (!marca[1]) nivel++;
    if (nivel === 0) return marcas.lastIndex;
  }
  return texto.length;
}

function fimDoBloco(texto, inicio) {
  const chaves = /\{\{|\}\}|\{|\}/g;
  chaves.lastIndex = inicio;
  let nivel = 1;
  let chave;
  while (nivel > 0 && (chave = chaves.exec(texto)) !== null) {
    if (chave[0] === '{') nivel++;
    else if (chave[0] === '}') nivel--;
  }
  return chaves.lastIndex;
}

function filhos(interno, condicional = false) {
  const inicio = /<div\b[^>]*>|@if \([^\n]*\{/g;
  const campos = [];
  let achado;
  while ((achado = inicio.exec(interno)) !== null) {
    if (achado[0].startsWith('@if')) {
      const fim = fimDoBloco(interno, inicio.lastIndex);
      campos.push(...filhos(interno.slice(inicio.lastIndex, fim - 1), true));
      inicio.lastIndex = fim;
    } else {
      campos.push({ abertura: achado[0], condicional });
      inicio.lastIndex = fimDoElemento(interno, achado.index);
    }
  }
  return campos;
}

function ocupacao(abertura, largura) {
  const classes = (/\sclass="([^"]*)"/.exec(abertura)?.[1] ?? '').split(/\s+/);
  return largura.prefixos.reduce((atual, prefixo) => {
    const classe = classes.find(c => c.startsWith(`${prefixo}col-span-`));
    return classe ? Number(classe.slice(`${prefixo}col-span-`.length)) : atual;
  }, 1);
}

function temBuraco(campos, largura) {
  let ocupado = 0;
  for (const campo of campos) {
    const colunas = ocupacao(campo.abertura, largura);
    if (ocupado + colunas > largura.colunas) return true;
    ocupado = (ocupado + colunas) % largura.colunas;
  }
  return ocupado !== 0;
}

const violacoes = [];
for (const arquivo of arquivosHtml(RAIZ)) {
  const conteudo = readFileSync(arquivo, 'utf8');
  const nome = relative(RAIZ, arquivo);
  const linhaDe = posicao => conteudo.slice(0, posicao).split('\n').length;

  if (!arquivo.endsWith(COMPONENTE_MULTI) && /<p-multi-?select\b/i.test(conteudo)) {
    violacoes.push(`${nome}  p-multiSelect direto: use <app-select-multi>`);
  }

  for (const filtro of conteudo.matchAll(/<(?:div|form) filtros\b/g)) {
    const bloco = conteudo.slice(filtro.index, fimDoElemento(conteudo, filtro.index));
    if (/<(input|select|p-select|app-select-)/.test(bloco) && !bloco.includes('grade-filtros')) {
      violacoes.push(`${nome}:${linhaDe(filtro.index)}  cartão de filtro sem grade-filtros`);
    }
    if (bloco.includes('grade-filtros') && /<button\b/.test(bloco)) {
      violacoes.push(`${nome}:${linhaDe(filtro.index)}  botões do filtro vão em <div filtrosBotoes>`);
    }
  }

  for (const grade of conteudo.matchAll(/<div class="grade-filtros">/g)) {
    const fim = fimDoElemento(conteudo, grade.index);
    const campos = filhos(conteudo.slice(grade.index + grade[0].length, fim - '</div>'.length));
    const variantes = [campos.filter(c => !c.condicional), campos];
    for (const largura of LARGURAS) {
      if (variantes.some(variante => temBuraco(variante, largura))) {
        violacoes.push(`${nome}:${linhaDe(grade.index)}  linha incompleta em ${largura.nome} (${largura.colunas} colunas)`);
      }
    }
  }
}

if (violacoes.length) {
  console.error('Cartão de filtro fora do padrão (.claude/standards/angular/diagramacao-de-cartoes.md):');
  violacoes.forEach(v => console.error('  ' + v));
  process.exit(1);
}
console.log('Cartões de filtro: padrão respeitado.');
