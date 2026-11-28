import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ComprovanteCartao} from '../components/comprovante-cartao/comprovante-cartao';
import {TipoComprovante} from '../lib/comprovante';
import {Comprovantes} from '../services/comprovante.service';
import {ProtemStore} from '../store/protem.store';

/**
 * Página do comprovante (/comprovante/:tipo/:id para aluno e professor,
 * /painel/comprovante/:tipo/:id para o responsável). Mostra o comprovante, com Imprimir e Baixar PDF;
 * se o item já voltou, dá para alternar entre o de retirada e o de devolução.
 */
@Component({
  selector: 'app-c1-comprovante',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, ComprovanteCartao],
  templateUrl: './C1Comprovante.html',
})
export class C1Comprovante {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(ProtemStore);
  readonly comprovantes = inject(Comprovantes);

  private readonly params = toSignal(this.route.paramMap, {initialValue: this.route.snapshot.paramMap});

  readonly tipo = computed<TipoComprovante>(() => (this.params().get('tipo') === 'devolucao' ? 'devolucao' : 'retirada'));
  readonly emprestimoId = computed(() => this.params().get('id') ?? '');

  readonly responsavel = computed(() => this.store.usuarioLogado()?.perfil === 'responsavel');
  /** Base dos links: o comprovante fica dentro do layout de cada perfil. */
  readonly base = computed(() => (this.responsavel() ? '/painel/comprovante' : '/comprovante'));
  readonly voltar = computed(() =>
    this.responsavel() ? {rota: '/painel/historico', rotulo: 'Histórico'} : {rota: '/comprovantes', rotulo: 'Meus comprovantes'},
  );

  readonly emprestimo = computed(() => this.comprovantes.emprestimoVisivel(this.emprestimoId()));
  readonly documento = computed(() => this.comprovantes.documento(this.tipo(), this.emprestimoId()));
  /** As abas só aparecem quando existem os dois comprovantes. */
  readonly temDevolucao = computed(() => Boolean(this.emprestimo()?.devolvidoEm));

  readonly abas: {tipo: TipoComprovante; rotulo: string}[] = [
    {tipo: 'retirada', rotulo: 'Retirada'},
    {tipo: 'devolucao', rotulo: 'Devolução'},
  ];
}
