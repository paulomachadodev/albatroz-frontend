import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { DadosEmpresaService } from '../../services/dados-empresa.service';
import { DadosEmpresa, SubstitutoTributario } from '../../models/dados-empresa.model';
import { ToastService } from '../../../../../core/feedback/toast.service';
import { CabecalhoConfiguracaoComponent } from '../../../../../shared/components/cabecalho-configuracao/cabecalho-configuracao.component';
import { BreadcrumbComponent } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { BtnIconeComponent } from '../../../../../shared/components/btn-icone/btn-icone.component';
import { PT_TOGGLE } from '../../../../../shared/utils/pt-toggle';
import { PERFIL_SELECT_PT } from '../../../../../shared/utils/pt-select';
import { BarraSalvarComponent } from '../../../../../shared/components/barra-salvar/barra-salvar.component';
import { ConfiguracaoFormularioBase } from '../../../configuracoes/pages/configuracoes-pagina/configuracao-formulario.base';
import { CampoMascaraComponent } from '../../../../../shared/components/campo-mascara/campo-mascara.component';

@Component({
  selector: 'app-dados-empresa',
  standalone: true,
  imports: [BarraSalvarComponent, BtnIconeComponent, CampoMascaraComponent, FormsModule, SelectModule, ToggleSwitchModule, CabecalhoConfiguracaoComponent, BreadcrumbComponent],
  templateUrl: './dados-empresa.component.html',
  host: { class: 'flex-1 flex flex-col min-h-0' }
})
export class DadosEmpresaComponent extends ConfiguracaoFormularioBase implements OnInit {
  readonly ufs = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE',
    'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
  ];

  readonly togglePt = PT_TOGGLE;
  readonly selectPt = PERFIL_SELECT_PT;
  readonly tiposPessoa = [{ valor: 'PJ', rotulo: 'Pessoa Jurídica' }, { valor: 'PF', rotulo: 'Pessoa Física' }];
  readonly canaisContato = [{ valor: 'email', rotulo: 'E-mail' }, { valor: 'whatsapp', rotulo: 'WhatsApp' }, { valor: 'telefone', rotulo: 'Telefone' }];
  readonly ufOpcoes: { valor: string | null; rotulo: string }[] = [{ valor: null, rotulo: '-' }, ...this.ufs.map(uf => ({ valor: uf, rotulo: uf }))];

  readonly regimes = [
    { id: 'mei', rotulo: 'MEI' },
    { id: 'sn', rotulo: 'Simples Nacional' },
    { id: 'sn_excesso', rotulo: 'Simples Nacional com excesso de sublimite' },
    { id: 'lucro_presumido', rotulo: 'Lucro Presumido' },
    { id: 'lucro_real', rotulo: 'Lucro Real' }
  ];

  carregando = signal(true);
  salvando = signal(false);
  enviandoLogo = signal(false);
  cnpjBloqueado = signal(false);

  empresa: DadosEmpresa | null = null;
  substitutos: SubstitutoTributario[] = [];

  private readonly service = inject(DadosEmpresaService);
  private readonly toast = inject(ToastService);

  ngOnInit() {
    this.carregar();
  }

  protected override recarregarDados(): void {
    this.carregar();
  }

  private carregar() {
    this.carregando.set(true);
    this.service.obter().subscribe({
      next: res => {
        this.aplicar(res.dados!);
        this.carregando.set(false);
      },
      error: err => {
        this.carregando.set(false);
        this.toast.erroServidor(err, 'Não foi possível carregar os dados da empresa.');
      }
    });
  }

  marcadoIsento(): boolean {
    return this.empresa?.ieIsento === 1;
  }

  alternarIsento() {
    if (!this.empresa) return;
    this.empresa.ieIsento = this.empresa.ieIsento === 1 ? 0 : 1;
  }

  adicionarSubstituto() {
    this.substitutos.push({ uf: '', inscricaoEstadual: '' });
  }

  removerSubstituto(indice: number) {
    this.substitutos.splice(indice, 1);
  }

  salvar() {
    if (!this.empresa) return;

    if (!this.empresa.nome?.trim()) {
      this.toast.erro('Informe o nome fantasia da empresa.');
      return;
    }

    const { id, logoUrl, ...dados } = this.empresa;
    this.salvando.set(true);
    this.service.salvar({ ...dados, substitutos: this.substitutos }).subscribe({
      next: res => {
        this.salvando.set(false);
        this.aplicar(res.dados!);
        this.marcarSalvo();
        this.toast.sucesso('Dados da empresa salvos.');
      },
      error: err => {
        this.salvando.set(false);
        this.toast.erroServidor(err, 'Não foi possível salvar os dados da empresa.');
      }
    });
  }

  aoEscolherLogo(evento: Event) {
    const entrada = evento.target as HTMLInputElement;
    const arquivo = entrada.files?.[0];
    if (!arquivo) return;

    if (arquivo.size > 2 * 1024 * 1024) {
      this.toast.erro('O arquivo do logo não deve ultrapassar 2 MB.');
      entrada.value = '';
      return;
    }

    const estavaAlterado = this.alterado();
    this.enviandoLogo.set(true);
    this.service.enviarLogo(arquivo).subscribe({
      next: res => {
        this.enviandoLogo.set(false);
        this.alterado.set(estavaAlterado);
        if (this.empresa) this.empresa.logoUrl = res.dados!.logoUrl;
        entrada.value = '';
        this.toast.sucesso('Logo atualizado.');
      },
      error: err => {
        this.enviandoLogo.set(false);
        this.alterado.set(estavaAlterado);
        entrada.value = '';
        this.toast.erroServidor(err, 'Não foi possível enviar o logo.');
      }
    });
  }

  private aplicar(dados: DadosEmpresa) {
    this.empresa = dados;
    this.cnpjBloqueado.set(!!dados.cnpj);
    this.substitutos = (dados.substitutos ?? []).map(s => ({ ...s }));
  }
}
