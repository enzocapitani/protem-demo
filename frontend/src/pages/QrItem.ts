import {ChangeDetectionStrategy, Component, computed, effect, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {map} from 'rxjs';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ProtemStore} from '../store/protem.store';
import {BrandLogo} from '../components/brand-logo/brand-logo';
import {acharItemPorCodigo, destinoQrResponsavel} from '../lib/qr-item';

/**
 * /qr/:codigo, o endereço do QR da etiqueta do item. Não tem tela própria: decide para onde ir.
 * - sem login: o login, que volta para cá depois de entrar;
 * - responsável: a retirada (item reservado), a devolução (emprestado ou atrasado) ou a ficha do item;
 * - aluno ou professor: a página do item no catálogo.
 * No modo api, se o item ainda não chegou do back-end, espera a conexão antes de dizer que não existe.
 */
@Component({
  selector: 'app-qr-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, BrandLogo],
  template: `
    <div class="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
      @if (naoEncontrado()) {
        <app-brand-logo variante="wordmark" [tamanho]="28" />
        <h1 class="page-title">Etiqueta não encontrada</h1>
        <p class="page-subtitle max-w-sm">Nenhum item com o código "{{ codigo() }}". Confira o patrimônio na etiqueta.</p>
        <a routerLink="/" class="btn btn-primary">Ir para o Protem</a>
      } @else {
        <p class="text-sm text-text-muted" role="status">Abrindo o item...</p>
      }
    </div>
  `,
})
export class QrItem {
  private readonly store = inject(ProtemStore);
  private readonly router = inject(Router);

  readonly codigo = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('codigo') ?? '')), {initialValue: ''});

  private readonly item = computed(() => acharItemPorCodigo(this.store.itens(), this.codigo()));
  readonly naoEncontrado = computed(() => !this.item() && this.store.conexao() !== 'conectando');

  constructor() {
    effect(() => {
      const usuario = this.store.usuarioLogado();
      if (!usuario) {
        this.router.navigate(['/login'], {queryParams: {voltar: `/qr/${encodeURIComponent(this.codigo())}`}, replaceUrl: true});
        return;
      }
      const item = this.item();
      if (!item) return;
      const destino = usuario.perfil === 'responsavel' ? destinoQrResponsavel(item) : ['/item', item.id];
      // replaceUrl: voltar do item não cai de novo aqui (e não redireciona outra vez)
      this.router.navigate(destino, {replaceUrl: true});
    });
  }
}
