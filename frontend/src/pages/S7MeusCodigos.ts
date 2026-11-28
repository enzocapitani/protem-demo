import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProtemStore } from '../store/protem.store';
import { MatIconModule } from '@angular/material/icon';
import { ItemThumb } from '../components/item-thumb/item-thumb';
import { CodigoOculto } from '../components/codigo-oculto/codigo-oculto';

import { formatDateShort } from '../lib/date-utils';

/** Só os códigos em uso agora: retirar hoje e devolver. O resto dos pedidos fica em Meus empréstimos. */
@Component({
  selector: 'app-s7-meus-codigos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, ItemThumb, CodigoOculto],
  templateUrl: './S7MeusCodigos.html',
})

export class S7MeusCodigos {
  readonly store = inject(ProtemStore);
  readonly codigos = this.store.meusCodigos;

  readonly semNada = computed(
    () => this.codigos().retiradas.length === 0 && this.codigos().devolucoes.length === 0,
  );

  formatarData(iso?: string) {
    if (!iso) return '—';
    return formatDateShort(iso);
  }
}
