import {ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {
  MAX_ITENS,
  MENTORIA,
  MIN_ITENS,
  PONTOS,
  POSICOES,
  calcularOrcamento,
  formatarCentavos,
  formatarInteiro,
  formatarReais,
  itensDaPosicao,
  limitarItens,
  posicaoDosItens,
} from '../../lib/preco';

const PRECO_MAXIMO = PONTOS[PONTOS.length - 1].preco;

/**
 * Calculadora de preço da landing: a pessoa arrasta a quantidade de itens do acervo
 * (ou digita) e o preço acompanha, com o número contando até o valor novo.
 * Fica sobre o navy da marca, que não muda no modo escuro.
 */
@Component({
  selector: 'app-calculadora-preco',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  styles: `
    .barra {
      position: relative;
      height: 0.5rem;
      border-radius: 999px;
      background: rgb(255 255 255 / 0.14);
    }
    .barra-cheia {
      position: absolute;
      inset: 0 auto 0 0;
      border-radius: inherit;
      background: var(--color-brand-blue);
      transition:
        width 0.35s ease,
        box-shadow 0.3s ease;
    }
    .barra-cheia[data-ativa='true'] {
      box-shadow:
        0 0 12px 1px rgb(47 107 255 / 0.75),
        0 0 28px 4px rgb(47 107 255 / 0.35);
    }
    .barra-arrasto .barra-cheia {
      transition: box-shadow 0.3s ease;
    }
    /* A barra de arrastar é um input range nativo (teclado, toque e leitor de tela de graça),
       transparente por cima do desenho da barra. Só o pino aparece. */
    .faixa {
      position: absolute;
      inset: -0.75rem 0;
      width: 100%;
      margin: 0;
      appearance: none;
      background: transparent;
      cursor: ew-resize;
    }
    .faixa::-webkit-slider-runnable-track {
      height: 2rem;
      background: transparent;
    }
    .faixa::-moz-range-track {
      height: 2rem;
      background: transparent;
    }
    .faixa::-webkit-slider-thumb {
      appearance: none;
      width: 0.5rem;
      height: 1.75rem;
      margin-top: 0.125rem;
      border-radius: 999px;
      background: #ffffff;
      border: 2px solid var(--color-brand-gold);
    }
    .faixa::-moz-range-thumb {
      width: 0.5rem;
      height: 1.75rem;
      border-radius: 999px;
      background: #ffffff;
      border: 2px solid var(--color-brand-gold);
    }
    .faixa:focus-visible {
      outline: none;
    }
    .faixa:focus-visible::-webkit-slider-thumb {
      outline: 2px solid #ffffff;
      outline-offset: 3px;
    }
    .faixa:focus-visible::-moz-range-thumb {
      outline: 2px solid #ffffff;
      outline-offset: 3px;
    }
    .numero {
      font-variant-numeric: tabular-nums;
    }
    /* O número de itens é um campo: parece texto grande até receber o foco */
    .campo-numero {
      width: 5.5ch;
      appearance: textfield;
      background: transparent;
      border: 0;
      border-bottom: 2px dashed rgb(255 255 255 / 0.35);
      color: #ffffff;
      text-align: right;
      padding: 0;
    }
    .campo-numero::-webkit-inner-spin-button,
    .campo-numero::-webkit-outer-spin-button {
      appearance: none;
      margin: 0;
    }
    .campo-numero:focus-visible {
      outline: 2px solid #ffffff;
      outline-offset: 4px;
      border-radius: 4px;
      border-bottom-color: transparent;
    }
  `,
  template: `
    <section class="bg-brand-navy text-white" aria-labelledby="titulo-precos">
      <div class="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-[1fr_1.15fr] md:items-center">
        <div class="flex flex-col gap-4">
          <p class="text-sm font-medium text-white/75">Planos</p>
          <h2 id="titulo-precos" class="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Você paga pelo tamanho do seu acervo.
          </h2>
          <p class="max-w-md text-white/80">
            O preço acompanha o volume de dados da escola: quantos itens vocês emprestam e quantas pessoas usam.
            Arraste a barra e veja.
          </p>
          <ul class="flex flex-col gap-2 text-white/85">
            <li class="flex items-center gap-2">
              <span class="flex text-brand-gold" aria-hidden="true"><mat-icon class="icon-sm" svgIcon="check" /></span> Pagamento único, sem mensalidade
            </li>
            <li class="flex items-center gap-2">
              <span class="flex text-brand-gold" aria-hidden="true"><mat-icon class="icon-sm" svgIcon="check" /></span> Suporte incluso
            </li>
            <li class="flex items-center gap-2">
              <span class="flex text-brand-gold" aria-hidden="true"><mat-icon class="icon-sm" svgIcon="check" /></span> Valor final revisado com os dados da sua escola
            </li>
          </ul>
        </div>

        <div class="flex flex-col gap-8 rounded-card border border-white/12 bg-white/5 p-6 sm:p-8">
          <!-- Itens: a barra que a pessoa arrasta -->
          <div class="flex flex-col gap-4">
            <div class="flex items-end justify-between gap-4">
              <label for="itens-acervo" class="flex items-center gap-2 whitespace-nowrap font-medium">
                <mat-icon class="icon-sm" svgIcon="inventory_2" aria-hidden="true" />
                Itens no acervo
              </label>
              <span class="flex items-baseline gap-1.5">
                <input
                  id="itens-acervo"
                  type="number"
                  inputmode="numeric"
                  class="campo-numero numero font-display text-3xl font-semibold leading-none sm:text-5xl"
                  [min]="min"
                  [max]="max"
                  [value]="itens()"
                  (change)="digitar($event)"
                  (keydown.enter)="digitar($event)"
                  aria-describedby="dica-precos"
                />
                <span class="text-sm text-white/75" aria-hidden="true">itens</span>
              </span>
            </div>
            <div class="barra barra-arrasto">
              <span class="barra-cheia" [style.width.%]="progressoItens()" [attr.data-ativa]="arrastando()"></span>
              <input
                type="range"
                class="faixa"
                aria-label="Itens no acervo"
                [attr.aria-valuetext]="textoDaBarra()"
                [min]="0"
                [max]="posicoes"
                [value]="posicao()"
                (input)="arrastar($event)"
                (pointerdown)="arrastando.set(true)"
                (pointerup)="arrastando.set(false)"
                (pointercancel)="arrastando.set(false)"
                (blur)="arrastando.set(false)"
              />
            </div>
          </div>

          <!-- Preço: acompanha os itens -->
          <div class="flex flex-col gap-4">
            <div class="flex items-end justify-between gap-4">
              <span class="flex items-center gap-2 font-medium">
                <mat-icon class="icon-sm" svgIcon="tag" aria-hidden="true" />
                Investimento
              </span>
              <span class="flex items-baseline gap-1.5">
                <span class="numero font-display text-3xl font-semibold leading-none sm:text-5xl">{{ precoTexto() }}</span>
              </span>
            </div>
            <div class="barra" aria-hidden="true">
              <span class="barra-cheia" [style.width.%]="progressoPreco()" [attr.data-ativa]="arrastando()"></span>
            </div>
          </div>

          <dl class="grid grid-cols-3 gap-4 border-t border-white/12 pt-6 text-sm">
            <div>
              <dt class="text-white/70">Porte</dt>
              <dd class="mt-1 font-medium">{{ orcamento().porte }}</dd>
            </div>
            <div>
              <dt class="text-white/70">Usuários</dt>
              <dd class="numero mt-1 font-medium">até {{ usuariosTexto() }}</dd>
            </div>
            <div>
              <dt class="text-white/70">Por item</dt>
              <dd class="numero mt-1 font-medium">{{ porItemTexto() }}</dd>
            </div>
          </dl>

          <p id="dica-precos" class="text-sm text-white/75">
            Arraste a barra ou digite a quantidade. Mais de {{ maxTexto }} itens: valor sob consulta.
            Valores de exemplo.
          </p>
        </div>

        <div class="flex flex-col gap-4 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-white/80">
            <span class="font-medium text-white">Mentoria digital: {{ mentoria }}</span> · {{ mentoriaDetalhe }}
          </p>
          <a routerLink="/login" class="btn btn-primary btn-lg">Experimentar a plataforma</a>
        </div>
      </div>
    </section>
  `,
})
export class CalculadoraPreco {
  readonly min = MIN_ITENS;
  readonly max = MAX_ITENS;
  readonly posicoes = POSICOES;
  readonly maxTexto = formatarInteiro(MAX_ITENS);
  readonly mentoria = formatarReais(MENTORIA.preco);
  readonly mentoriaDetalhe = MENTORIA.detalhe;

  /** Começa no meio do caminho de uma escola média. */
  readonly itens = signal(350);
  readonly arrastando = signal(false);

  readonly orcamento = computed(() => calcularOrcamento(this.itens()));
  readonly posicao = computed(() => posicaoDosItens(this.itens()));
  readonly progressoItens = computed(() => (this.posicao() / POSICOES) * 100);
  readonly progressoPreco = computed(() => (this.orcamento().preco / PRECO_MAXIMO) * 100);
  readonly usuariosTexto = computed(() => formatarInteiro(this.orcamento().usuarios));
  readonly porItemTexto = computed(() => formatarCentavos(this.orcamento().porItem));
  readonly textoDaBarra = computed(
    () => `${formatarInteiro(this.itens())} itens, ${formatarReais(this.orcamento().preco)}, ${this.orcamento().porte}`,
  );

  /** Preço que aparece na tela: conta do valor anterior até o novo. */
  private readonly precoExibido = signal(calcularOrcamento(350).preco);
  readonly precoTexto = computed(() => formatarReais(this.precoExibido()));

  private quadro = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.quadro));
    effect(() => {
      const alvo = this.orcamento().preco;
      untracked(() => this.animarAte(alvo));
    });
  }

  arrastar(evento: Event) {
    this.arrastando.set(true);
    this.itens.set(itensDaPosicao(Number((evento.target as HTMLInputElement).value)));
  }

  digitar(evento: Event) {
    const campo = evento.target as HTMLInputElement;
    const itens = limitarItens(Number(campo.value));
    this.itens.set(itens);
    // Valor fora da faixa ou vazio: o campo volta a mostrar o que vale
    campo.value = String(itens);
  }

  private animarAte(alvo: number) {
    cancelAnimationFrame(this.quadro);
    const inicio = this.precoExibido();
    if (inicio === alvo || this.semMovimento()) {
      this.precoExibido.set(alvo);
      return;
    }
    const duracao = 400;
    const comeco = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - comeco) / duracao);
      const suave = 1 - Math.pow(1 - t, 3);
      this.precoExibido.set(t === 1 ? alvo : Math.round((inicio + (alvo - inicio) * suave) / 10) * 10);
      if (t < 1) this.quadro = requestAnimationFrame(passo);
    };
    this.quadro = requestAnimationFrame(passo);
  }

  private semMovimento(): boolean {
    return (
      document.documentElement.dataset['movimento'] === 'reduzido' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
