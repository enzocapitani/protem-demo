import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ProtemStore} from '../../store/protem.store';
import {CodigoOculto} from '../codigo-oculto/codigo-oculto';
import {ItemThumb} from '../item-thumb/item-thumb';
import {formatDateShort} from '../../lib/date-utils';
import {plural} from '../../lib/categoria-utils';

/**
 * "Para fazer agora" no topo do Catálogo (a tela de entrada de quem pede): o que retirar hoje,
 * o que devolver e até quando, com o código ali mesmo, e quantos pedidos estão em análise.
 * Sem nada pendente, não aparece.
 */
@Component({
  selector: 'app-agora-solicitante',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, CodigoOculto, ItemThumb],
  // Sem nada pendente, o componente não ocupa lugar (nem o espaço entre os blocos da página)
  host: {class: 'contents'},
  template: `
    @if (temAlgo()) {
      <section class="flex flex-col gap-3" aria-labelledby="titulo-agora">
        <h2 id="titulo-agora" class="section-title">Para fazer agora</h2>
        <ul class="card divide-y divide-border">
          @for (r of codigos().retiradas; track r.id) {
            <li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
              <div class="flex min-w-0 flex-1 items-center gap-4">
                @if (r.item) {
                  <app-item-thumb [item]="r.item" [tamanhoIcone]="22" class="size-12 shrink-0 rounded-control" />
                }
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-x-2 font-semibold">
                    {{ r.item?.nome ?? 'Item' }}
                    <span class="rounded-full bg-reservado-bg px-2.5 py-0.5 text-xs font-medium text-reservado">Retire hoje</span>
                  </p>
                  <p class="text-sm text-text-muted">Até as 23h59, no setor do acervo. Mostre o código ao responsável.</p>
                </div>
              </div>
              <app-codigo-oculto class="shrink-0" [codigo]="r.codigo" rotulo="Código de retirada" />
            </li>
          }
          @for (d of codigos().devolucoes; track d.id) {
            <li class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
              <div class="flex min-w-0 flex-1 items-center gap-4">
                @if (d.item) {
                  <app-item-thumb [item]="d.item" [tamanhoIcone]="22" class="size-12 shrink-0 rounded-control" />
                }
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-x-2 font-semibold">
                    {{ d.item?.nome ?? 'Item' }}
                    @if (d.atrasado) {
                      <span class="rounded-full bg-atrasado-bg px-2.5 py-0.5 text-xs font-medium text-atrasado">Atrasado</span>
                    } @else {
                      <span class="rounded-full bg-emprestado-bg px-2.5 py-0.5 text-xs font-medium text-emprestado">Com você</span>
                    }
                  </p>
                  <p class="text-sm" [class]="d.atrasado ? 'text-danger' : 'text-text-muted'">
                    Devolva até {{ data(d.devolucaoPrevista) }}. Mostre o código na devolução.
                  </p>
                </div>
              </div>
              <app-codigo-oculto class="shrink-0" [codigo]="d.codigo" rotulo="Código de devolução" />
            </li>
          }
          @if (emAnalise() > 0) {
            <li>
              <a routerLink="/meus-emprestimos" [queryParams]="{aba: 'pendentes'}" class="flex items-center gap-4 p-4 transition-colors hover:bg-bg sm:px-5">
                <span class="flex size-12 shrink-0 items-center justify-center rounded-control bg-brand-soft text-primary-strong" aria-hidden="true">
                  <mat-icon svgIcon="hourglass_top" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold">{{ plural(emAnalise(), 'pedido em análise', 'pedidos em análise') }}</span>
                  <span class="block text-sm text-text-muted">O responsável pelo acervo ainda vai responder.</span>
                </span>
                <mat-icon class="icon-sm shrink-0 text-primary-hover" svgIcon="chevron_right" aria-hidden="true" />
              </a>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class AgoraSolicitante {
  private readonly store = inject(ProtemStore);
  readonly plural = plural;

  readonly codigos = this.store.meusCodigos;

  readonly emAnalise = computed(() => {
    const u = this.store.usuarioLogado();
    if (!u) return 0;
    return this.store.solicitacoes().filter((s) => s.solicitanteId === u.id && s.status === 'pendente').length;
  });

  readonly temAlgo = computed(
    () => this.codigos().retiradas.length + this.codigos().devolucoes.length + this.emAnalise() > 0,
  );

  data(iso: string) {
    return formatDateShort(iso);
  }
}
