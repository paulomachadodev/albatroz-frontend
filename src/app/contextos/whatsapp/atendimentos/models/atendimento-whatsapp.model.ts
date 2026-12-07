export type AtendimentoWhatsappStatus = 'Ativo' | 'Aguardando' | 'Com atendente' | 'Encerrado';

export enum SituacaoContagemAtendimento {
  Atendimento = 1,
  SemResposta = 2,
  SemMensagemDoCliente = 3,
  SomenteArquivo = 4
}

export interface AtendimentoWhatsappResumo {
  id: number;
  protocolo: string;
  whatsappId: string;
  idContato?: number;
  nomeContato?: string;
  nomeWhatsapp?: string;
  totalMensagens: number;
  intervencoesHumanas: number;
  cotacoesLista: number;
  inicio: string;
  fim?: string;
  ultimaMensagem: string;
  status: AtendimentoWhatsappStatus;
  situacaoContagem: SituacaoContagemAtendimento;
  listaAguardandoSeparacao: boolean;
}

export interface AtendimentoWhatsappMensal {
  ano: number;
  mes: number;
  totalAtendimentos: number;
  totalSemResposta: number;
}

export interface AtendimentoWhatsappDiario {
  dia: number;
  totalAtendimentos: number;
  totalSemResposta: number;
}

export type AtendimentoWhatsappRemetente = 'Cliente' | 'Albia' | 'Atendente' | 'Sistema';

export interface AtendimentoWhatsappMensagem {
  quem: AtendimentoWhatsappRemetente;
  mensagem: string | null;
  dataHora: string;
}
