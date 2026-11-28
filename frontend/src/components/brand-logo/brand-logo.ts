import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

/**
 * Arquivos da marca, em public/brand/logo. Cada um em versão clara (para fundo claro)
 * e escura (para fundo escuro). O favicon e o manifest usam simbolo-icone.
 */
const ARQUIVOS = {
  wordmark: {claro: 'brand/logo/wordmark-claro.svg', escuro: 'brand/logo/wordmark-escuro.svg'},
  simbolo: {claro: 'brand/logo/simbolo-claro.svg', escuro: 'brand/logo/simbolo-escuro.svg'},
};

/** Logotipo do Protem: a wordmark (nome) ou só o símbolo. */
@Component({
  selector: 'app-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {class: 'inline-flex items-center'},
  template: `
    @if (variante() === 'wordmark') {
      <img [src]="arquivos.wordmark[tom()]" alt="Protem" [style.height.px]="tamanho()" class="block w-auto max-w-full" />
    } @else {
      <img [src]="arquivos.simbolo[tom()]" alt="Protem" [style.width.px]="tamanho()" [style.height.px]="tamanho()" class="block shrink-0" />
    }
  `,
})
export class BrandLogo {
  readonly variante = input<'wordmark' | 'simbolo'>('wordmark');
  /** Altura em px (na wordmark, a largura acompanha a proporção do arquivo). */
  readonly tamanho = input(32);
  /** Versão para fundo escuro (menu e cabeçalhos em navy). */
  readonly escuro = input(false);

  readonly arquivos = ARQUIVOS;
  readonly tom = computed(() => (this.escuro() ? 'escuro' : 'claro'));
}
