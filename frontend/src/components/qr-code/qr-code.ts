import {ChangeDetectionStrategy, Component, effect, input, signal} from '@angular/core';
import QRCode from 'qrcode';

/** QR code real (legível pelo leitor da tela R4) gerado a partir de um texto. */
@Component({
  selector: 'app-qr-code',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {class: 'inline-block'},
  template: `
    @if (url()) {
      <img [src]="url()" [alt]="'QR code ' + valor()" [width]="tamanho()" [height]="tamanho()" class="block" />
    } @else {
      <div class="animate-pulse rounded-md bg-brand-soft" [style.width.px]="tamanho()" [style.height.px]="tamanho()"></div>
    }
  `,
})
export class QrCode {
  readonly valor = input.required<string>();
  readonly tamanho = input(160);

  readonly url = signal('');

  constructor() {
    effect(() => {
      const valor = this.valor();
      // Gera em resolução dobrada para ficar nítido em telas de alta densidade.
      // Margem de 4 módulos (a "zona de silêncio" que o padrão do QR pede): com 1, o leitor
      // confunde a borda da etiqueta com o código e demora mais para achar o QR.
      QRCode.toDataURL(valor, {width: this.tamanho() * 2, margin: 4, color: {dark: corDoToken('--color-brand-navy'), light: '#ffffff'}})
        .then((url) => this.url.set(url))
        .catch(() => this.url.set(''));
    });
  }
}

/** Lê uma cor do tema (styles.css) para a biblioteca de QR, que precisa do valor em hex. */
function corDoToken(variavel: string): string {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(variavel).trim();
  return /^#[0-9a-f]{6}$/i.test(valor) ? valor : '#000000';
}
