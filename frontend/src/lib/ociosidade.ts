import {Emprestimo, Item, Solicitacao} from '../types/models';
import {parseDate} from './date-utils';

/** A partir de quantos dias sem sair um item disponível conta como parado (o responsável escolhe). */
export const OPCOES_DIAS_PARADO = [7, 15, 30, 60] as const;
export const DIAS_PARA_PARADO = OPCOES_DIAS_PARADO[0];

export interface ItemParado {
  item: Item;
  /** Dias desde o último movimento (pedido, retirada ou devolução). null: nunca foi pedido. */
  dias: number | null;
}

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Itens disponíveis que ninguém pede há `limite` dias ou mais (ou nunca pediu),
 * do mais parado para o menos. Itens emprestados, reservados ou em manutenção não entram:
 * eles estão em uso ou fora do catálogo.
 */
export function itensParados(
  itens: readonly Item[],
  emprestimos: readonly Emprestimo[],
  solicitacoes: readonly Solicitacao[],
  agora: Date,
  limite: number = DIAS_PARA_PARADO,
): ItemParado[] {
  const ultimoMovimento = new Map<string, number>();
  const registrar = (itemId: string, iso?: string) => {
    if (!iso) return;
    const ms = parseDate(iso).getTime();
    if (ms > (ultimoMovimento.get(itemId) ?? -Infinity)) ultimoMovimento.set(itemId, ms);
  };
  for (const s of solicitacoes) registrar(s.itemId, s.criadoEm);
  for (const e of emprestimos) {
    registrar(e.itemId, e.retiradoEm);
    registrar(e.itemId, e.devolvidoEm);
  }

  return itens
    .filter((item) => item.status === 'disponivel')
    .map((item): ItemParado => {
      const ms = ultimoMovimento.get(item.id);
      return {item, dias: ms === undefined ? null : Math.max(0, Math.floor((agora.getTime() - ms) / DIA_MS))};
    })
    .filter((p) => p.dias === null || p.dias >= limite)
    .sort((a, b) => (b.dias ?? Infinity) - (a.dias ?? Infinity) || a.item.nome.localeCompare(b.item.nome, 'pt-BR'));
}
