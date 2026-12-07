import { spawn } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = 4399;
const ENDERECO = `http://localhost:${PORTA}`;
const PASTA_PUBLICA = 'imagens-ajuda/atendimentos-whatsapp';
const PASTA_IMAGENS = join(RAIZ, 'public', PASTA_PUBLICA);
const ARQUIVO_MEDIDAS = join(RAIZ, 'src/app/contextos/ajuda/artigos/atendimentos-whatsapp.prints.ts');
const AGORA = new Date('2026-12-07T14:30:00-03:00');
const PORTAS_DA_API = ['5100', '5200', '5500'];
const ENDERECOS_DE_FONTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const AMPLIACAO = 1.5;
const TELA_LARGA = { width: 2000, height: 950 };
const TELA_ESTREITA = { width: 820, height: 950 };
const TELA_DO_FILTRO = { width: 1100, height: 950 };

const atendimento = (id, nome, telefone, extras = {}) => ({
  id,
  protocolo: `EX-${String(id).padStart(4, '0')}`,
  whatsappId: `${telefone}@c.us`,
  nomeWhatsapp: nome,
  totalMensagens: 6,
  intervencoesHumanas: 0,
  cotacoesLista: 0,
  inicio: '2026-12-07T09:10:00-03:00',
  ultimaMensagem: '2026-12-07T14:12:00-03:00',
  status: 'Ativo',
  situacaoContagem: 1,
  listaAguardandoSeparacao: false,
  ...extras
});

const COMUNS = [
  atendimento(101, 'Maria Exemplo', '5522900000001', { intervencoesHumanas: 2, status: 'Com atendente' }),
  atendimento(102, 'João Modelo', '5522900000002', {
    idContato: 2, nomeContato: 'João Modelo', ultimaMensagem: '2026-12-07T11:40:00-03:00',
    fim: '2026-12-07T13:00:00-03:00', status: 'Encerrado'
  }),
  atendimento(103, 'Ana Teste', '5522900000003', { ultimaMensagem: '2026-12-06T16:05:00-03:00', inicio: '2026-12-06T15:50:00-03:00' })
];

const SO_ARQUIVO = [
  atendimento(110, 'Carlos Amostra', '5522900000004', {
    situacaoContagem: 4, totalMensagens: 1, inicio: '2026-12-07T10:05:00-03:00', ultimaMensagem: '2026-12-07T10:05:00-03:00'
  })
];

const COM_LISTA = [
  atendimento(120, 'Beatriz Fictícia', '5522900000005', {
    listaAguardandoSeparacao: true, totalMensagens: 2, ultimaMensagem: '2026-12-07T13:50:00-03:00'
  })
];

const CONVERSAS = {
  101: [
    { quem: 'Cliente', mensagem: 'Bom dia! Vocês têm papel cartão azul?', dataHora: '2026-12-07T09:10:00-03:00' },
    { quem: 'Albia', mensagem: 'Bom dia! Temos sim. De quantas folhas você precisa?', dataHora: '2026-12-07T09:11:00-03:00' },
    { quem: 'Cliente', mensagem: 'Preciso de 10 folhas.', dataHora: '2026-12-07T09:14:00-03:00' },
    { quem: 'Atendente', mensagem: 'Já deixei separado no balcão para você.', dataHora: '2026-12-07T14:12:00-03:00' }
  ],
  120: [
    { quem: 'Cliente', mensagem: '*LISTA A SEPARAR - SITE*\n2 cadernos\n1 caixa de lápis de cor\n3 canetas azuis', dataHora: '2026-12-07T13:50:00-03:00' },
    { quem: 'Albia', mensagem: 'Recebemos sua lista. Um colega vai separar e falar com você.', dataHora: '2026-12-07T13:50:30-03:00' }
  ]
};

const CLIENTES = [
  { id: 1, nome: 'Maria Exemplo', telefone: '22900000001' },
  { id: 9, nome: 'Maria Demonstração', telefone: '22900000009' }
];

const porMes = [38, 41, 55, 47, 52, 49, 61, 58, 66, 71, 69, 24]
  .map((total, indice) => ({ ano: 2026, mes: indice + 1, totalAtendimentos: total, totalSemResposta: 0 }));
const porDia = [5, 4, 6, 3, 2, 1, 3]
  .map((total, indice) => ({ dia: indice + 1, totalAtendimentos: total, totalSemResposta: 0 }));

function paginar(itens) {
  return { dados: itens, totalRegistros: itens.length, paginaAtual: 1, totalPaginas: 1 };
}

function responderApi(url) {
  const caminho = url.pathname;
  if (caminho.endsWith('/atendimento/whatsapp')) {
    if (url.searchParams.get('tipo') === 'lista_pendente') return paginar(COM_LISTA);
    if (url.searchParams.get('contagem') === '4') return paginar(SO_ARQUIVO);
    return paginar(COMUNS);
  }
  if (caminho.endsWith('/por-mes')) return porMes;
  if (caminho.endsWith('/por-dia')) return porDia;
  const mensagens = caminho.match(/\/atendimento\/whatsapp\/(\d+)\/mensagens$/);
  if (mensagens) return CONVERSAS[mensagens[1]] ?? [];
  if (caminho.includes('/contatos')) return CLIENTES;
  if (caminho.endsWith('/configuracoes/flags')) return { tinyAtivo: false, tinyPush: false };
  return null;
}

async function interceptar(rota) {
  const url = new URL(rota.request().url());
  if (url.hostname === 'localhost' && url.port === String(PORTA)) return rota.continue();
  if (url.hostname === 'localhost' && PORTAS_DA_API.includes(url.port)) {
    const cabecalhos = {
      'access-control-allow-origin': ENDERECO,
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'access-control-allow-credentials': 'true'
    };
    if (rota.request().method() === 'OPTIONS') return rota.fulfill({ status: 204, headers: cabecalhos });
    return rota.fulfill({ status: 200, headers: cabecalhos, json: { sucesso: true, dados: responderApi(url) } });
  }
  if (ENDERECOS_DE_FONTES.includes(url.hostname)) return rota.continue();
  return rota.abort();
}

function sessaoFicticia() {
  const codificar = valor => Buffer.from(JSON.stringify(valor)).toString('base64url');
  const token = `${codificar({ alg: 'none' })}.${codificar({ sub: '1', empresa_id: '999', exp: 4102444800 })}.exemplo`;
  const usuario = {
    id: 1, nome: 'Pessoa Exemplo', email: 'exemplo@exemplo.invalid', perfis: [],
    permissoes: ['produtos:ler', 'painel_estoque:ler', 'atendimento:ler', 'atendimento:editar'], temaPreferido: 'light'
  };
  return { token, usuario: JSON.stringify(usuario) };
}

async function servidorNoAr() {
  try {
    return (await fetch(ENDERECO)).ok;
  } catch {
    return false;
  }
}

async function iniciarServidor() {
  if (await servidorNoAr()) throw new Error(`A porta ${PORTA} já está em uso. Feche o processo e rode de novo.`);
  const servidor = spawn(process.execPath, [join(RAIZ, 'node_modules/@angular/cli/bin/ng.js'), 'serve', '--port', String(PORTA), '--watch=false'], {
    cwd: RAIZ, stdio: ['ignore', 'ignore', 'inherit']
  });
  let encerramento = null;
  servidor.on('error', erro => (encerramento = erro.message));
  servidor.on('exit', (codigo, sinal) => (encerramento = `código ${codigo ?? sinal}`));
  const limite = Date.now() + 240000;
  while (Date.now() < limite) {
    if (encerramento) throw new Error(`O servidor local encerrou antes de responder (${encerramento}).`);
    if (await servidorNoAr()) return servidor;
    await new Promise(resolver => setTimeout(resolver, 1000));
  }
  servidor.kill();
  throw new Error('O servidor local não respondeu a tempo.');
}

async function aguardarTela(pagina) {
  await pagina.waitForLoadState('networkidle');
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.waitForTimeout(700);
}

async function caixa(alvo) {
  const medida = await alvo.boundingBox();
  if (!medida) throw new Error(`Elemento não visível: ${alvo}`);
  return medida;
}

async function converterParaWebp(pagina, png) {
  const dados = await pagina.evaluate(async base64 => {
    const imagem = new Image();
    imagem.src = `data:image/png;base64,${base64}`;
    await imagem.decode();
    const tela = document.createElement('canvas');
    tela.width = imagem.width;
    tela.height = imagem.height;
    tela.getContext('2d').drawImage(imagem, 0, 0);
    return tela.toDataURL('image/webp', 0.86).split(',')[1];
  }, png.toString('base64'));
  return Buffer.from(dados, 'base64');
}

const medidas = {};
const imagens = {};

async function fotografar(pagina, nome, { destaque, numero, enquadrar = [destaque], folga = 14 }) {
  await destaque.scrollIntoViewIfNeeded();
  await pagina.mouse.move(0, 0);
  await pagina.waitForTimeout(250);
  const alvo = await caixa(destaque);
  await pagina.evaluate(({ alvo, numero }) => {
    const marca = document.createElement('div');
    marca.id = 'marca-ajuda';
    Object.assign(marca.style, {
      position: 'fixed', zIndex: '100000', pointerEvents: 'none', boxSizing: 'border-box',
      left: `${alvo.x - 5}px`, top: `${alvo.y - 5}px`, width: `${alvo.width + 10}px`, height: `${alvo.height + 10}px`,
      border: '3px solid #e11d48', borderRadius: '10px'
    });
    const bola = document.createElement('div');
    bola.textContent = String(numero);
    Object.assign(bola.style, {
      position: 'absolute', left: '-15px', top: '-15px', width: '28px', height: '28px', borderRadius: '50%',
      background: '#e11d48', color: '#fff', font: '700 16px Inter, sans-serif', lineHeight: '24px',
      textAlign: 'center', border: '2px solid #fff', boxSizing: 'border-box'
    });
    marca.appendChild(bola);
    document.body.appendChild(marca);
  }, { alvo, numero });

  const caixas = [{ x: alvo.x - 20, y: alvo.y - 20, width: alvo.width + 25, height: alvo.height + 25 }];
  for (const item of enquadrar) caixas.push(await caixa(item));
  const tamanho = pagina.viewportSize();
  const x = Math.max(0, Math.floor(Math.min(...caixas.map(c => c.x)) - folga));
  const y = Math.max(0, Math.floor(Math.min(...caixas.map(c => c.y)) - folga));
  const largura = Math.min(tamanho.width, Math.ceil(Math.max(...caixas.map(c => c.x + c.width)) + folga)) - x;
  const altura = Math.min(tamanho.height, Math.ceil(Math.max(...caixas.map(c => c.y + c.height)) + folga)) - y;

  const png = await pagina.screenshot({ clip: { x, y, width: largura, height: altura }, animations: 'disabled' });
  await pagina.evaluate(() => document.getElementById('marca-ajuda')?.remove());
  imagens[`${nome}.webp`] = await converterParaWebp(pagina, png);
  const chave = nome.replace(/-(\w)/g, (_, letra) => letra.toUpperCase());
  medidas[chave] = { arquivo: `${PASTA_PUBLICA}/${nome}.webp`, largura, altura };
}

async function abrirTela(pagina) {
  await pagina.goto(`${ENDERECO}/whatsapp/atendimentos`);
  await pagina.locator('tbody tr', { hasText: 'Maria Exemplo' }).waitFor();
  await aguardarTela(pagina);
}

async function capturarMenu(pagina) {
  const menu = pagina.locator('aside');
  const modulo = menu.getByRole('button', { name: /Atendimento/ });
  const item = menu.getByRole('link', { name: 'WhatsApp' });
  const enquadrar = [menu.getByRole('button', { name: /Estoque/ }), menu.getByRole('link', { name: /Ajuda/ }), modulo, item];
  await fotografar(pagina, 'menu-atendimento', { destaque: modulo, numero: 1, enquadrar });
  await fotografar(pagina, 'menu-whatsapp', { destaque: item, numero: 2, enquadrar });
}

async function capturarConversa(pagina) {
  const linhas = pagina.locator('tbody tr');
  const cabecalhos = pagina.locator('thead th');
  const nome = linhas.nth(0).locator('td').nth(1);
  await linhas.nth(2).scrollIntoViewIfNeeded();
  await fotografar(pagina, 'abrir-conversa', {
    destaque: nome, numero: 1, enquadrar: [cabecalhos.nth(0), cabecalhos.nth(1), linhas.nth(2).locator('td').nth(1)], folga: 4
  });

  await linhas.nth(0).locator('td').nth(1).click();
  const gaveta = pagina.locator('app-drawer');
  const titulo = gaveta.locator('h2');
  const busca = gaveta.getByPlaceholder('Buscar nas mensagens...');
  const fechar = gaveta.getByRole('button').first();
  const mensagens = gaveta.locator('.space-y-3');
  await gaveta.getByText('Preciso de 10 folhas.').waitFor();
  await aguardarTela(pagina);
  await fotografar(pagina, 'ler-conversa', { destaque: mensagens, numero: 2, enquadrar: [titulo, fechar, mensagens] });
  await fotografar(pagina, 'buscar-mensagem', { destaque: busca, numero: 3, enquadrar: [titulo, fechar, busca] });
  await fotografar(pagina, 'fechar-conversa', { destaque: fechar, numero: 4, enquadrar: [titulo, fechar, busca] });
  await fechar.click();
}

async function capturarDatas(pagina) {
  await pagina.setViewportSize(TELA_DO_FILTRO);
  const de = pagina.locator('#atendimento-de').locator('..');
  const ate = pagina.locator('#atendimento-ate').locator('..');
  const filtrar = pagina.getByRole('button', { name: 'Filtrar', exact: true });
  const limpar = pagina.getByRole('button', { name: 'Limpar', exact: true });
  await fotografar(pagina, 'data-de', { destaque: de, numero: 1, enquadrar: [de, ate, filtrar, limpar] });
  await fotografar(pagina, 'data-ate', { destaque: ate, numero: 2, enquadrar: [de, ate, filtrar, limpar], folga: 8 });
  await fotografar(pagina, 'filtrar', { destaque: filtrar, numero: 3, enquadrar: [de, ate, filtrar, limpar] });
  await fotografar(pagina, 'limpar', { destaque: limpar, numero: 4, enquadrar: [de, ate, filtrar, limpar] });
  await pagina.setViewportSize(TELA_LARGA);
}

async function capturarSoArquivo(pagina) {
  const campo = pagina.locator('#atendimento-contagem');
  const grupo = campo.locator('..');
  await campo.selectOption({ label: 'Só arquivo (impressão)' });
  await campo.evaluate(elemento => {
    elemento.size = elemento.options.length;
    elemento.style.overflow = 'hidden';
    for (const opcao of elemento.options) opcao.style.padding = '5px 20px';
  });
  await fotografar(pagina, 'exibir-so-arquivo', { destaque: campo.locator('option:checked'), numero: 1, enquadrar: [grupo.locator('xpath=preceding-sibling::div[1]'), grupo], folga: 8 });
  await campo.evaluate(elemento => {
    elemento.size = 0;
    elemento.style.overflow = '';
    for (const opcao of elemento.options) opcao.style.padding = '';
  });

  const filtrar = pagina.getByRole('button', { name: 'Filtrar', exact: true });
  const limpar = pagina.getByRole('button', { name: 'Limpar', exact: true });
  const datas = [pagina.locator('#atendimento-de').locator('..'), pagina.locator('#atendimento-ate').locator('..')];
  await pagina.setViewportSize(TELA_DO_FILTRO);
  await fotografar(pagina, 'filtrar-so-arquivo', { destaque: filtrar, numero: 2, enquadrar: [...datas, filtrar, limpar] });
  await pagina.setViewportSize(TELA_LARGA);
  await filtrar.click();
  const linha = pagina.locator('tbody tr', { hasText: 'Carlos Amostra' });
  await linha.waitFor();
  await aguardarTela(pagina);
  const cabecalhos = pagina.locator('thead th');
  await fotografar(pagina, 'linha-so-arquivo', {
    destaque: linha.locator('td').nth(1), numero: 3,
    enquadrar: [cabecalhos.nth(0), cabecalhos.nth(1), linha.locator('td').nth(0)], folga: 4
  });
}

async function capturarListas(pagina) {
  await pagina.setViewportSize(TELA_ESTREITA);
  await abrirTela(pagina);
  const aviso = pagina.locator('[role="status"]', { hasText: 'aguardando separação' });
  const verPedidos = aviso.getByRole('button', { name: 'Ver pedidos' });
  await fotografar(pagina, 'aviso-listas', { destaque: verPedidos, numero: 1, enquadrar: [aviso] });

  await pagina.setViewportSize(TELA_LARGA);
  await verPedidos.click();
  const linha = pagina.locator('tbody tr', { hasText: 'Beatriz Fictícia' });
  await linha.waitFor();
  await aguardarTela(pagina);
  const cabecalhos = pagina.locator('thead th');
  await fotografar(pagina, 'selo-lista', {
    destaque: linha.locator('td').nth(0), numero: 2,
    enquadrar: [cabecalhos.nth(0), cabecalhos.nth(1), linha.locator('td').nth(0), linha.locator('td').nth(1)], folga: 4
  });

  await linha.locator('td').nth(1).click();
  const gaveta = pagina.locator('app-drawer');
  await gaveta.getByText('3 canetas azuis').waitFor();
  await aguardarTela(pagina);
  const pedido = gaveta.locator('.space-y-3 > div').first().locator('> div');
  await fotografar(pagina, 'pedido-de-lista', {
    destaque: pedido, numero: 3, enquadrar: [gaveta.locator('h2'), gaveta.getByRole('button').first(), gaveta.locator('.space-y-3')]
  });
  await gaveta.getByRole('button').first().click();
}

async function capturarVinculo(pagina) {
  await abrirTela(pagina);
  const linha = pagina.locator('tbody tr', { hasText: 'Maria Exemplo' });
  const cabecalhos = pagina.locator('thead th');
  const total = await cabecalhos.count();
  const colunaAcoes = [cabecalhos.nth(total - 2), cabecalhos.nth(total - 1), pagina.locator('tbody tr').nth(2).locator('td').last()];
  const vincular = linha.getByRole('button', { name: 'Vincular a um contato' });
  await pagina.locator('tbody tr').nth(2).scrollIntoViewIfNeeded();
  await fotografar(pagina, 'icone-vincular', { destaque: vincular, numero: 1, enquadrar: colunaAcoes, folga: 4 });

  const botaoAutomatico = pagina.getByRole('button', { name: 'Vincular automaticamente' });
  await botaoAutomatico.scrollIntoViewIfNeeded();
  await fotografar(pagina, 'vincular-automatico', {
    destaque: botaoAutomatico, numero: 1, enquadrar: [pagina.locator('app-botao-ajuda'), botaoAutomatico], folga: 20
  });

  await vincular.click();
  const janela = pagina.locator('app-modal [role="dialog"] > div').last();
  await janela.getByPlaceholder(/Buscar por nome/).fill('Maria');
  const primeiro = janela.locator('li').first();
  await primeiro.waitFor();
  await aguardarTela(pagina);
  await fotografar(pagina, 'buscar-cliente', { destaque: primeiro, numero: 2, enquadrar: [janela] });
  await primeiro.click();
  await fotografar(pagina, 'botao-vincular', {
    destaque: janela.getByRole('button', { name: 'Vincular', exact: true }), numero: 3, enquadrar: [janela]
  });
  await janela.getByRole('button', { name: 'Cancelar' }).click();
}

async function capturarBloqueio(pagina) {
  const linha = pagina.locator('tbody tr', { hasText: 'Maria Exemplo' });
  const cabecalhos = pagina.locator('thead th');
  const total = await cabecalhos.count();
  const bloquear = linha.getByRole('button', { name: /Bloquear este contato/ });
  await pagina.locator('tbody tr').nth(2).scrollIntoViewIfNeeded();
  await fotografar(pagina, 'icone-bloquear', {
    destaque: bloquear, numero: 1,
    enquadrar: [cabecalhos.nth(total - 2), cabecalhos.nth(total - 1), pagina.locator('tbody tr').nth(2).locator('td').last()], folga: 4
  });
  await bloquear.click();
  const janela = pagina.locator('app-confirm-dialog > div > div');
  await janela.waitFor();
  await aguardarTela(pagina);
  await fotografar(pagina, 'confirmar-bloqueio', {
    destaque: janela.getByRole('button', { name: 'Bloquear', exact: true }), numero: 2, enquadrar: [janela]
  });
  await janela.getByRole('button', { name: 'Cancelar' }).click();
}

async function gravarImagens() {
  await rm(PASTA_IMAGENS, { recursive: true, force: true });
  await mkdir(PASTA_IMAGENS, { recursive: true });
  for (const [nome, conteudo] of Object.entries(imagens)) await writeFile(join(PASTA_IMAGENS, nome), conteudo);
}

async function gravarMedidas() {
  const linhas = Object.entries(medidas).map(([chave, m]) =>
    `  ${chave}: { arquivo: '${m.arquivo}', largura: ${m.largura}, altura: ${m.altura} }`);
  await writeFile(ARQUIVO_MEDIDAS, `export const PRINTS_ATENDIMENTOS_WHATSAPP = {\n${linhas.join(',\n')}\n};\n`);
}

const servidor = await iniciarServidor();
let navegador;
try {
  navegador = await chromium.launch({ channel: process.env.AJUDA_NAVEGADOR ?? 'chrome', args: ['--lang=pt-BR'] });
  const contexto = await navegador.newContext({
    viewport: TELA_LARGA, deviceScaleFactor: AMPLIACAO, locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block'
  });
  await contexto.route('**/*', interceptar);
  await contexto.addInitScript(({ token, usuario }) => {
    localStorage.setItem('albatroz.access', token);
    localStorage.setItem('albatroz.refresh', 'exemplo');
    localStorage.setItem('albatroz.user', usuario);
  }, sessaoFicticia());
  const pagina = await contexto.newPage();
  await pagina.clock.setFixedTime(AGORA);

  await abrirTela(pagina);
  await capturarMenu(pagina);
  await capturarConversa(pagina);
  await capturarDatas(pagina);
  await capturarSoArquivo(pagina);
  await capturarListas(pagina);
  await capturarVinculo(pagina);
  await capturarBloqueio(pagina);
  await gravarImagens();
  await gravarMedidas();
  console.log(`${Object.keys(medidas).length} imagens geradas em ${PASTA_IMAGENS}`);
} finally {
  await navegador?.close();
  servidor.kill();
}
