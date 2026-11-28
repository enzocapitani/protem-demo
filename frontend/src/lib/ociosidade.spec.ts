import {Emprestimo, Item, Solicitacao} from '../types/models';
import {getInitialDemoState} from '../store/demo-data';
import {parseDate} from './date-utils';
import {itensParados} from './ociosidade';

const item = (id: string, nome: string, status: Item['status'] = 'disponivel') => ({id, nome, status}) as Item;
const pedido = (itemId: string, criadoEm: string) => ({itemId, criadoEm}) as Solicitacao;
const emprestimo = (itemId: string, retiradoEm: string, devolvidoEm?: string) => ({itemId, retiradoEm, devolvidoEm}) as Emprestimo;

const agora = new Date('2026-11-26T12:00:00');

describe('itens parados', () => {
  it('conta os dias desde o último movimento (pedido, retirada ou devolução)', () => {
    const r = itensParados(
      [item('a', 'Projetor')],
      [emprestimo('a', '2026-09-01T10:00:00', '2026-09-20T10:00:00')],
      [pedido('a', '2026-08-30T10:00:00')],
      agora,
    );
    expect(r).toEqual([{item: item('a', 'Projetor'), dias: 67}]);
  });

  it('item que nunca foi pedido aparece primeiro, como nunca saiu', () => {
    const r = itensParados([item('a', 'Arduino'), item('b', 'Bola')], [], [pedido('a', '2026-09-01T10:00:00')], agora);
    expect(r.map((p) => [p.item.id, p.dias])).toEqual([
      ['b', null],
      ['a', 86],
    ]);
  });

  it('item com movimento recente não está parado', () => {
    expect(itensParados([item('a', 'Notebook')], [], [pedido('a', '2026-11-10T10:00:00')], agora, 30)).toEqual([]);
  });

  it('só conta itens disponíveis', () => {
    const itens = [item('a', 'Câmera', 'emprestado'), item('b', 'Tripé', 'manutencao' as Item['status'])];
    expect(itensParados(itens, [], [], agora)).toEqual([]);
  });

  it('o limite de dias é configurável', () => {
    const r = itensParados([item('a', 'Tablet')], [], [pedido('a', '2026-11-16T12:00:00')], agora, 7);
    expect(r[0].dias).toBe(10);
  });

  it('a demonstração tem itens parados para a tela não ficar vazia', () => {
    const s = getInitialDemoState();
    const r = itensParados(s.itens, s.emprestimos, s.solicitacoes, parseDate(s.agora), 7);
    expect(r.length).toBeGreaterThan(2);
  });
});
