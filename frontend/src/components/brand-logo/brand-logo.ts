import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/**
 * Arquivos da marca, em public/brand/logo. Para trocar a logo, substitua os arquivos
 * mantendo os nomes: o app, o favicon e o manifest acompanham.
 * A logo nova (wordmark e símbolo) está guardada na tag do git "logo-nova".
 */
const ARQUIVOS = {
  horizontal: 'brand/logo/horizontal.svg',
  icone: 'brand/logo/icone.svg',
};

/**
 * Logotipo do Protem, em um único lugar para trocar depois.
 *
 * - variante "horizontal" (ícone + nome) e "icone": usam os arquivos de public/brand/logo.
 *   Ficam nas telas de entrada (login e landing), em tamanho grande. O nome no arquivo
 *   horizontal é navy, então essa variante é só para fundo claro.
 * - variante "padrao": o ícone do arquivo com o nome em texto, para o menu e os
 *   cabeçalhos em navy ([escuro]="true" deixa o nome em branco).
 */
@Component({
  selector: 'app-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {class: 'inline-flex items-center gap-2.5'},
  template: `
    @switch (variante()) {
      @case ('horizontal') {
        <span class="logo-claro flex flex-col gap-2">
          <img [src]="arquivos.horizontal" alt="Protem" [style.height.px]="tamanho()" class="block w-auto max-w-full" />
          @if (comSubtitulo()) {
            <span class="text-sm text-text-muted">Plataforma Web de Empréstimos</span>
          }
        </span>
      }
      @case ('icone') {
        <img [src]="arquivos.icone" alt="Protem" [style.width.px]="tamanho()" [style.height.px]="tamanho()" class="block shrink-0" />
      }
      @default {
        <img [src]="arquivos.icone" alt="" aria-hidden="true" [style.width.px]="tamanho()" [style.height.px]="tamanho()" class="block shrink-0" />
        @if (comNome()) {
          <span class="flex flex-col gap-1">
            <span
              class="font-display text-lg font-semibold leading-none tracking-tight"
              [class]="escuro() ? 'text-white' : 'text-text-heading'"
            >
              Protem
            </span>
            @if (comSubtitulo()) {
              <span class="text-xs leading-none" [class]="escuro() ? 'text-white/65' : 'text-text-muted'">
                Plataforma Web de Empréstimos
              </span>
            }
          </span>
        }
      }
    }
  `,
})
export class BrandLogo {
  readonly variante = input<'padrao' | 'horizontal' | 'icone'>('padrao');
  /** Altura em px (na variante horizontal, a largura acompanha a proporção do arquivo). */
  readonly tamanho = input(32);
  readonly comNome = input(true);
  readonly comSubtitulo = input(false);
  /** Texto em branco, para usar sobre o navy (menu lateral e cabeçalhos). */
  readonly escuro = input(false);

  readonly arquivos = ARQUIVOS;
}
