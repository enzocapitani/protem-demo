import {ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal} from '@angular/core';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ProtemStore} from '../store/protem.store';
import {MatIconModule} from '@angular/material/icon';
import {ItemThumb} from '../components/item-thumb/item-thumb';
import {StatusBadge} from '../components/status-badge/status-badge';
import {plural} from '../lib/categoria-utils';
import {addDays, formatDateShort, toDateInputValue} from '../lib/date-utils';

interface OpcaoData {
  iso: string;
  rotulo: string;
  data: string;
}

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/**
 * Item e pedido na mesma tela: a pessoa vê o item, escolhe quando devolve e pede.
 * As datas possíveis vão de hoje até o prazo da categoria (RN02); a mais longa já vem marcada.
 */
@Component({
  selector: 'app-s2-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, ItemThumb, StatusBadge],
  templateUrl: './S2Item.html',
})
export class S2Item {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly store = inject(ProtemStore);

  readonly plural = plural;

  readonly itemId = computed(() => this.route.snapshot.paramMap.get('id') || '');

  readonly item = computed(() => {
    const id = this.itemId();
    return this.store.itens().find((i) => i.id === id) || null;
  });

  readonly subcategoria = computed(() => {
    const id = this.item()?.subcategoriaId;
    return id ? this.store.subcategorias().find((s) => s.id === id) || null : null;
  });

  readonly categoria = computed(() => {
    const it = this.item();
    if (!it) return null;
    return this.store.categorias().find((c) => c.id === it.categoriaId) || null;
  });

  /** RN03 e RN06: a conta e o limite da categoria permitem pedir? */
  readonly permissao = computed(() => {
    const it = this.item();
    if (!it) {
      return {pode: false, motivo: 'Item inexistente.', itensAtuais: 0, limiteMax: 1};
    }
    return this.store.verificarPermissaoSolicitacao(it.categoriaId);
  });

  /** RN02: de hoje até hoje + prazo da categoria. */
  readonly opcoesData = computed<OpcaoData[]>(() => {
    const agora = this.store.agora();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const prazo = this.categoria()?.prazoMaxDias ?? 1;
    return Array.from({length: prazo + 1}, (_, n) => {
      const dia = addDays(hoje, n);
      const rotulo = n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : DIAS_SEMANA[dia.getDay()];
      return {iso: toDateInputValue(dia), rotulo, data: formatDateShort(dia).slice(0, 5)};
    });
  });

  /** Já vem marcado o prazo máximo; a pessoa só muda se quiser devolver antes. */
  readonly dataEscolhida = linkedSignal(() => this.opcoesData().at(-1)?.iso ?? '');

  readonly enviando = signal(false);
  readonly mensagemErro = signal<string | null>(null);

  escolher(iso: string) {
    this.dataEscolhida.set(iso);
    this.mensagemErro.set(null);
  }

  pedir() {
    const it = this.item();
    const user = this.store.usuarioLogado();
    if (!it || !user || this.enviando()) return;
    this.enviando.set(true);
    const resultado = this.store.solicitarEmprestimo(it.id, user.id, this.dataEscolhida());
    this.enviando.set(false);
    if (resultado.sucesso) {
      this.router.navigate(['/meus-emprestimos'], {
        state: {sucesso: `Pedido enviado. Você recebe um aviso quando o responsável responder.`},
      });
    } else {
      this.mensagemErro.set(resultado.mensagem);
    }
  }
}
