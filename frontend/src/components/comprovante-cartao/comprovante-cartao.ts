import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {DocumentoComprovante} from '../../lib/comprovante';
import {QrCode} from '../qr-code/qr-code';

/**
 * O comprovante na tela, no jeito de um comprovante de Pix: confirmação no topo, item em destaque,
 * detalhes em seções e, no rodapé, o código de autenticação com o QR. É também o que vai para a
 * impressão (classe "area-impressao", veja styles.css).
 */
@Component({
  selector: 'app-comprovante-cartao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, QrCode],
  host: {class: 'block'},
  template: `
    @let doc = documento();
    <article class="area-impressao comprovante-papel card mx-auto w-full max-w-md overflow-hidden" [attr.aria-label]="doc.titulo">
      <div class="h-1.5 bg-brand-navy" aria-hidden="true"></div>

      <header class="flex flex-col items-center gap-2 px-6 pb-5 pt-7 text-center">
        <span class="flex size-14 items-center justify-center rounded-full bg-ok-soft text-ok" aria-hidden="true">
          <mat-icon class="icon-lg" svgIcon="check_circle" />
        </span>
        <h2 class="font-display text-xl font-semibold text-text">{{ doc.titulo }}</h2>
        <p class="text-sm text-text-muted">{{ doc.quando }}</p>
        @if (doc.alerta) {
          <p class="mt-1 rounded-full bg-warn-soft px-3 py-1 text-xs font-semibold text-warn">{{ doc.alerta }}</p>
        }
      </header>

      <div class="border-t border-dashed border-border px-6 py-5">
        <p class="text-xs font-medium uppercase tracking-wide text-text-muted">Item</p>
        <p class="mt-1 font-display text-lg font-semibold leading-snug">{{ doc.item.nome }}</p>
        <p class="mt-0.5 text-sm text-text-muted">
          Patrimônio <span class="font-mono">{{ doc.item.patrimonio }}</span> · {{ doc.item.categoria }}
        </p>
      </div>

      @for (secao of doc.secoes; track secao.titulo) {
        <section class="border-t border-border px-6 py-4" [attr.aria-label]="secao.titulo">
          <h3 class="text-xs font-medium uppercase tracking-wide text-text-muted">{{ secao.titulo }}</h3>
          <dl class="mt-2 flex flex-col gap-1.5 text-sm">
            @for (linha of secao.linhas; track linha[0]) {
              <div class="flex items-start justify-between gap-4">
                <dt class="text-text-muted">{{ linha[0] }}</dt>
                <dd class="text-right font-medium">{{ linha[1] }}</dd>
              </div>
            }
          </dl>
        </section>
      }

      <p class="border-t border-border px-6 py-4 text-sm text-text-muted">{{ doc.observacao }}</p>

      <footer class="flex flex-col items-center gap-2 border-t border-dashed border-border bg-brand-soft/40 px-6 py-6 text-center">
        <app-qr-code [valor]="doc.qr" [tamanho]="144" class="rounded-control bg-white" />
        <p class="mt-1 text-xs text-text-muted">Código de autenticação</p>
        <p class="font-mono text-lg font-semibold tracking-wider text-text">{{ doc.codigo }}</p>
        <p class="max-w-xs text-xs text-text-muted">
          O responsável pelo acervo confere este comprovante em Validar comprovante, digitando o código ou lendo o QR.
        </p>
        <p class="text-xs text-text-muted">Emitido em {{ doc.geradoEm }}</p>
      </footer>
    </article>
  `,
})
export class ComprovanteCartao {
  readonly documento = input.required<DocumentoComprovante>();
}
