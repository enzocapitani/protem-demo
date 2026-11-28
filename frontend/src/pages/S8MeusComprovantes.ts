import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ItemThumb} from '../components/item-thumb/item-thumb';
import {TipoComprovante, listarComprovantes} from '../lib/comprovante';
import {formatDateTime} from '../lib/date-utils';
import {ProtemStore} from '../store/protem.store';

type Filtro = TipoComprovante | 'todos';

/**
 * Meus comprovantes: um de retirada para cada item que a pessoa já pegou e um de devolução
 * para cada item que já voltou. Nada é guardado: cada comprovante é montado do empréstimo.
 */
@Component({
  selector: 'app-s8-meus-comprovantes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, ItemThumb],
  templateUrl: './S8MeusComprovantes.html',
})
export class S8MeusComprovantes {
  readonly store = inject(ProtemStore);

  readonly filtro = signal<Filtro>('todos');

  readonly todos = computed(() => {
    const usuario = this.store.usuarioLogado();
    if (!usuario) return [];
    const itens = this.store.itens();
    return listarComprovantes(this.store.emprestimos().filter((e) => e.usuarioId === usuario.id)).map((c) => ({
      ...c,
      item: itens.find((i) => i.id === c.itemId),
    }));
  });

  readonly filtros = computed(() => {
    const todos = this.todos();
    return [
      {valor: 'todos' as const, rotulo: 'Todos', total: todos.length},
      {valor: 'retirada' as const, rotulo: 'Retiradas', total: todos.filter((c) => c.tipo === 'retirada').length},
      {valor: 'devolucao' as const, rotulo: 'Devoluções', total: todos.filter((c) => c.tipo === 'devolucao').length},
    ];
  });

  readonly lista = computed(() => {
    const f = this.filtro();
    return this.todos().filter((c) => f === 'todos' || c.tipo === f);
  });

  readonly formatarDataHora = formatDateTime;
}
