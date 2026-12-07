import { ArtigoAjuda } from '../models/artigo-ajuda.model';
import { PRINTS_ATENDIMENTOS_WHATSAPP as PRINTS } from './atendimentos-whatsapp.prints';

export const ARTIGO_ATENDIMENTOS_WHATSAPP: ArtigoAjuda = {
  slug: 'atendimentos-whatsapp',
  area: 'Atendimento',
  titulo: 'Conversas do WhatsApp',
  resumo: 'Ler as conversas da loja, achar um cliente e ver os pedidos de lista.',
  permissao: 'atendimento:ler',
  paraQueServe: 'Esta tela mostra as conversas que os clientes tiveram com a loja pelo WhatsApp.',
  tela: { rota: '/whatsapp/atendimentos', rotuloDoBotao: 'Abrir a tela de conversas' },
  bomSaber: [
    'A tela se atualiza sozinha a cada meio minuto. Você não precisa fazer nada para as conversas novas aparecerem.',
    'Ao abrir, aparecem as conversas deste mês. Quem escreveu por último fica no alto.',
    'Albia é o nome da atendente automática da loja, que responde os clientes sozinha.',
    'Na coluna "Início / Fim", a data de cima é quando a conversa começou e a de baixo é quando terminou.',
    'Os nomes e telefones das imagens são inventados, só para servir de exemplo.',
    'No celular, a tela pode ficar um pouco diferente das imagens. Os nomes dos botões são os mesmos.'
  ],
  secoes: [
    {
      id: 'abrir',
      titulo: 'Abrir a tela',
      explicacao: 'No celular, toque primeiro no botão com três risquinhos, no alto, para o menu aparecer.',
      passos: [
        {
          texto: 'No menu, clique em "Atendimento".',
          print: PRINTS.menuAtendimento,
          descricaoDaImagem: 'Menu do sistema com a palavra Atendimento destacada e o número 1.'
        },
        {
          texto: 'Logo abaixo, clique em "WhatsApp".',
          print: PRINTS.menuWhatsapp,
          descricaoDaImagem: 'Menu aberto com a palavra WhatsApp destacada e o número 2.'
        }
      ]
    },
    {
      id: 'ler',
      titulo: 'Ler uma conversa',
      passos: [
        {
          texto: 'Na lista, clique no nome do cliente.',
          print: PRINTS.abrirConversa,
          descricaoDaImagem: 'Começo da lista de conversas com o nome do primeiro cliente destacado.'
        },
        {
          texto: 'Leia a conversa de cima para baixo.',
          detalhe: 'O que está do lado esquerdo foi o cliente que escreveu. O que está do lado direito foi a loja ou a Albia.',
          print: PRINTS.lerConversa,
          descricaoDaImagem: 'Conversa aberta, com as mensagens do cliente à esquerda e as da loja à direita.'
        },
        {
          texto: 'Para achar uma palavra, escreva no campo "Buscar nas mensagens".',
          print: PRINTS.buscarMensagem,
          descricaoDaImagem: 'Alto da conversa com o campo Buscar nas mensagens destacado.'
        },
        {
          texto: 'Para fechar, clique no "X" no alto.',
          print: PRINTS.fecharConversa,
          descricaoDaImagem: 'Alto da conversa com o X de fechar destacado.'
        }
      ]
    },
    {
      id: 'datas',
      titulo: 'Ver conversas de outros dias',
      explicacao: 'No celular, toque primeiro em "Filtros" para os campos aparecerem.',
      passos: [
        {
          texto: 'Em "De", escolha o primeiro dia que você quer ver.',
          print: PRINTS.dataDe,
          descricaoDaImagem: 'Campos De e Até, com o campo De destacado.'
        },
        {
          texto: 'Em "Até", escolha o último dia.',
          detalhe: 'Para ver só o dia de hoje, coloque a data de hoje nos dois campos.',
          print: PRINTS.dataAte,
          descricaoDaImagem: 'Campos De e Até, com o campo Até destacado.'
        },
        {
          texto: 'Clique em "Filtrar".',
          detalhe: 'A lista só muda depois desse clique.',
          print: PRINTS.filtrar,
          descricaoDaImagem: 'Botão Filtrar destacado, abaixo dos campos De e Até.'
        },
        {
          texto: 'Para voltar a ver o mês atual, clique em "Limpar".',
          print: PRINTS.limpar,
          descricaoDaImagem: 'Botão Limpar destacado, ao lado do botão Filtrar.'
        }
      ]
    },
    {
      id: 'arquivos',
      titulo: 'Ver quem só mandou arquivo para imprimir',
      explicacao: 'Quando o cliente só manda uma foto ou um documento, sem escrever nem falar, e ninguém da loja respondeu, ele não aparece na lista de sempre nem entra nos gráficos. A Albia também não responde. Nada é apagado: siga os passos abaixo. No celular, toque primeiro em "Filtros" para os campos aparecerem.',
      passos: [
        {
          texto: 'No campo "Exibir", escolha "Só arquivo (impressão)".',
          print: PRINTS.exibirSoArquivo,
          descricaoDaImagem: 'Campo Exibir aberto, com a opção Só arquivo (impressão) destacada.'
        },
        {
          texto: 'Clique em "Filtrar".',
          print: PRINTS.filtrarSoArquivo,
          descricaoDaImagem: 'Botão Filtrar destacado.'
        },
        {
          texto: 'Clique no cliente para ver o que ele mandou.',
          detalhe: 'A tela mostra que chegou um arquivo. Se for um documento, aparece o nome dele; se for uma foto, aparece só "[Foto]". Para abrir ou imprimir, use o WhatsApp da loja.',
          print: PRINTS.linhaSoArquivo,
          descricaoDaImagem: 'Lista mostrando um cliente com a etiqueta Só arquivo.'
        }
      ]
    },
    {
      id: 'listas',
      titulo: 'Atender um pedido de lista feito pelo site',
      explicacao: 'Quando um cliente pede uma lista pelo site e ninguém respondeu, aparece um aviso amarelo no alto da tela.',
      passos: [
        {
          texto: 'No aviso amarelo, clique em "Ver pedidos".',
          print: PRINTS.avisoListas,
          descricaoDaImagem: 'Aviso amarelo de lista aguardando separação, com o botão Ver pedidos destacado.'
        },
        {
          texto: 'Clique no cliente que tem a etiqueta "Lista a separar".',
          print: PRINTS.seloLista,
          descricaoDaImagem: 'Lista com a etiqueta Lista a separar destacada.'
        },
        {
          texto: 'Leia o pedido do cliente.',
          detalhe: 'Depois responda pelo WhatsApp da loja. Quando alguém da loja responde, o aviso daquele cliente some sozinho. Para voltar à lista de sempre, clique em "Limpar".',
          print: PRINTS.pedidoDeLista,
          descricaoDaImagem: 'Conversa aberta com a mensagem do pedido de lista destacada.'
        }
      ]
    },
    {
      id: 'ligar',
      titulo: 'Ligar a conversa ao cadastro do cliente',
      explicacao: 'Assim a conversa passa a mostrar o nome que está no cadastro da loja.',
      passos: [
        {
          texto: 'No fim da linha do cliente, clique no desenho de corrente.',
          detalhe: 'Corrente verde quer dizer que a conversa já está ligada a um cadastro.',
          print: PRINTS.iconeVincular,
          descricaoDaImagem: 'Coluna Ações com o desenho de corrente destacado.'
        },
        {
          texto: 'Escreva o nome ou o telefone e clique no cliente certo.',
          print: PRINTS.buscarCliente,
          descricaoDaImagem: 'Janela Vincular contato com o primeiro cliente encontrado destacado.'
        },
        {
          texto: 'Clique em "Vincular".',
          print: PRINTS.botaoVincular,
          descricaoDaImagem: 'Janela Vincular contato com o botão Vincular destacado.'
        }
      ]
    },
    {
      id: 'ligar-todos',
      titulo: 'Ligar várias conversas de uma vez',
      passos: [
        {
          texto: 'No alto da tela, clique em "Vincular automaticamente".',
          detalhe: 'O sistema liga sozinho as conversas em que o telefone é igual ao de um único cliente cadastrado. As outras você liga uma a uma.',
          print: PRINTS.vincularAutomatico,
          descricaoDaImagem: 'Botão Vincular automaticamente destacado.'
        }
      ]
    },
    {
      id: 'bloquear',
      titulo: 'Fazer a Albia parar de responder uma pessoa',
      passos: [
        {
          texto: 'No fim da linha da pessoa, clique no desenho vermelho de proibido.',
          print: PRINTS.iconeBloquear,
          descricaoDaImagem: 'Coluna Ações com o desenho vermelho de proibido destacado.'
        },
        {
          texto: 'Confira o nome e clique em "Bloquear".',
          detalhe: 'As conversas antigas continuam guardadas. Para voltar atrás, peça ao responsável pela loja.',
          print: PRINTS.confirmarBloqueio,
          descricaoDaImagem: 'Pergunta de confirmação com o botão Bloquear destacado.'
        }
      ]
    }
  ],
  palavras: [
    { palavra: 'Ativo', significado: 'A conversa está acontecendo.' },
    { palavra: 'Aguardando', significado: 'Falta o cliente confirmar a lista dele.' },
    { palavra: 'Atendente', significado: 'Alguém da loja respondeu há pouco tempo.' },
    { palavra: 'Encerrado', significado: 'A conversa terminou.' },
    { palavra: 'Sem resposta', significado: 'O cliente escreveu e a conversa terminou sem resposta.' },
    { palavra: 'Sem mensagem', significado: 'O cliente ainda não escreveu nada.' },
    { palavra: 'Só arquivo', significado: 'O cliente só mandou foto ou documento.' },
    { palavra: 'Aberto', significado: 'Aparece no lugar da data de fim enquanto a conversa não terminou.' }
  ],
  problemas: [
    {
      situacao: 'Uma conversa que eu sei que existe não aparece.',
      oQueFazer: 'No celular, toque primeiro em "Filtros". No campo "Exibir", escolha "Todos" e clique em "Filtrar". Se ainda não aparecer, escolha um período maior em "De" e "Até".'
    },
    {
      situacao: 'Aparece "Nenhum atendimento no período".',
      oQueFazer: 'Não houve conversa nesses dias. Escolha um período maior ou clique em "Limpar".'
    },
    {
      situacao: 'Aparece "A data inicial não pode ser maior que a final."',
      oQueFazer: 'As datas estão trocadas. Em "De" vai o dia mais antigo e em "Até" o dia mais novo.'
    },
    {
      situacao: 'Já atendi o pedido de lista, mas o aviso continua.',
      oQueFazer: 'O aviso só some quando a resposta vai pelo WhatsApp da loja. Resposta por ligação ou no balcão não conta: mande uma mensagem para o cliente.'
    },
    {
      situacao: 'Aparece "Você não tem permissão para fazer isso."',
      oQueFazer: 'Seu usuário não pode fazer essa ação. Peça ao responsável pela loja.'
    },
    {
      situacao: 'Aparece "Sem conexão com o servidor."',
      oQueFazer: 'Confira se a internet está funcionando e tente de novo.'
    }
  ]
};
