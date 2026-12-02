import { Routes } from '@angular/router';
import { permissaoGuard } from '../../../core/auth/permissao.guard';
import { configuracaoAlteradaGuard } from './pages/configuracoes-pagina/configuracao-formulario.base';

const editarConfiguracao = { canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'configuracoes:ler' } };

export const CONFIGURACOES_ROUTES: Routes = [
  { path: 'banco-imagens', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'integracoes_sociais:ler' }, title: 'Banco de imagens', loadComponent: () => import('./pages/configuracoes-pagina/banco-imagens-configuracao.component').then(m => m.BancoImagensConfiguracaoComponent) },
  { path: 'agente-atendimento', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'atendimento:ler' }, title: 'Agente de Atendimento IA', loadComponent: () => import('./pages/configuracoes-pagina/agente-atendimento.component').then(m => m.AgenteAtendimentoComponent) },
  { path: 'waha', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'waha:ler' }, title: 'Integração WAHA (WhatsApp)', loadComponent: () => import('./pages/configuracoes-pagina/waha-configuracao.component').then(m => m.WahaConfiguracaoComponent) },
  { path: 'whatsapp-meta', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'whatsapp_meta:ler' }, title: 'WhatsApp (API oficial)', loadComponent: () => import('./pages/configuracoes-pagina/whatsapp-meta-configuracao.component').then(m => m.WhatsappMetaConfiguracaoComponent) },
  { path: 'mercado-livre', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'integracoes_marketplace:ler' }, title: 'Mercado Livre', loadComponent: () => import('./pages/configuracoes-pagina/mercado-livre-configuracao.component').then(m => m.MercadoLivreConfiguracaoComponent) },
  { path: 'redes-sociais', canActivate: [permissaoGuard], data: { permissao: 'integracoes_sociais:ler' }, title: 'Redes sociais', loadComponent: () => import('./pages/configuracoes-pagina/perfis-sociais.component').then(m => m.PerfisSociaisComponent) },
  { path: 'identidade-marca', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'identidade_marca:ler' }, title: 'Identidade da marca', loadComponent: () => import('./pages/configuracoes-pagina/identidade-marca.component').then(m => m.IdentidadeMarcaComponent) },
  { path: 'ia/limites', canActivate: [permissaoGuard], canDeactivate: [configuracaoAlteradaGuard], data: { permissao: 'ia_configuracoes:ler' }, title: 'Limites de IA', loadComponent: () => import('./pages/configuracoes-pagina/ia-limites.component').then(m => m.IaLimitesComponent) },
  { path: 'ia/consumo', canActivate: [permissaoGuard], data: { permissao: 'ia_consumo:ler' }, title: 'Consumo de IA', loadComponent: () => import('./pages/configuracoes-pagina/ia-consumo.component').then(m => m.IaConsumoComponent) },
  { path: 'ia/validacoes', canActivate: [permissaoGuard], data: { permissao: 'ia_configuracoes:ler' }, title: 'Histórico de validações Google', loadComponent: () => import('./pages/configuracoes-pagina/ia-validacoes.component').then(m => m.IaValidacoesComponent) },
  { path: '', pathMatch: 'full', title: 'Configurações', loadComponent: () => import('./pages/configuracoes-pagina/configuracoes-pagina.component').then(m => m.ConfiguracoesPaginaComponent) },
  { path: 'ia', ...editarConfiguracao, data: { permissao: 'ia_configuracoes:ler' }, title: 'Inteligência artificial', loadComponent: () => import('./pages/configuracoes-pagina/ia-configuracao.component').then(m => m.IaConfiguracaoComponent) },
  { path: 'email', ...editarConfiguracao, title: 'E-mail e SMTP', loadComponent: () => import('./pages/configuracoes-pagina/email-configuracao.component').then(m => m.EmailConfiguracaoComponent) },
  { path: 'listas-preco', ...editarConfiguracao, data: { permissao: 'produtos:ler' }, title: 'Listas de preço', loadComponent: () => import('./pages/configuracoes-pagina/venda-configuracao.component').then(m => m.VendaConfiguracaoComponent) },
  { path: 'metas', ...editarConfiguracao, title: 'Metas e vendedores', loadComponent: () => import('./pages/configuracoes-pagina/metas-configuracao.component').then(m => m.MetasConfiguracaoComponent) },
  { path: 'condicoes-comerciais', ...editarConfiguracao, data: { permissao: 'cotacoes:ler' }, title: 'Condições comerciais', loadComponent: () => import('./pages/configuracoes-pagina/condicoes-comerciais-configuracao.component').then(m => m.CondicoesComerciaisConfiguracaoComponent) },
  { path: 'estoque', ...editarConfiguracao, title: 'Parâmetros de estoque', loadComponent: () => import('./pages/configuracoes-pagina/estoque-configuracao.component').then(m => m.EstoqueConfiguracaoComponent) },
  { path: 'fiscal', ...editarConfiguracao, title: 'Fiscal e bancos CNAB', loadComponent: () => import('./pages/configuracoes-pagina/fiscal-configuracao.component').then(m => m.FiscalConfiguracaoComponent) },
  { path: 'catalogos', ...editarConfiguracao, title: 'Catálogos e site', loadComponent: () => import('./pages/configuracoes-pagina/integracoes-configuracao.component').then(m => m.IntegracoesConfiguracaoComponent) },
  { path: 'alertas-sincronizacao', ...editarConfiguracao, title: 'Alertas de sincronização', loadComponent: () => import('./pages/configuracoes-pagina/tiny-etl-configuracao.component').then(m => m.TinyEtlConfiguracaoComponent) }
];
