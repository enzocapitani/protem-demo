import {Item} from '../types/models';
import {acharItemPorCodigo, destinoQrResponsavel, enderecoQrItem, lerCodigoItem} from './qr-item';

const item = (status: Item['status']): Item => ({
  id: 'i1',
  categoriaId: 'c',
  nome: 'Projetor',
  descricao: '',
  patrimonio: 'NX-0001',
  codigoQr: 'NX-PROJ-001',
  status,
});

describe('QR da etiqueta do item', () => {
  it('monta o endereço com a origem e lê o código de volta', () => {
    const endereco = enderecoQrItem('NX-PROJ-001', 'https://protem.app/');
    expect(endereco).toBe('https://protem.app/qr/NX-PROJ-001');
    expect(lerCodigoItem(endereco)).toBe('NX-PROJ-001');
  });

  it('aceita o código puro das etiquetas antigas, em qualquer caixa', () => {
    expect(lerCodigoItem('  nx-proj-001 ')).toBe('NX-PROJ-001');
    expect(acharItemPorCodigo([item('disponivel')], 'nx-proj-001')?.id).toBe('i1');
    expect(acharItemPorCodigo([item('disponivel')], 'http://localhost:4200/qr/nx-0001')?.id).toBe('i1');
    expect(acharItemPorCodigo([item('disponivel')], 'OUTRO')).toBeUndefined();
  });

  it('leva o responsável para a retirada, a devolução ou a ficha do item', () => {
    expect(destinoQrResponsavel(item('reservado'))).toEqual(['/painel/retirada', 'i1']);
    expect(destinoQrResponsavel(item('emprestado'))).toEqual(['/painel/devolucao', 'i1']);
    expect(destinoQrResponsavel(item('atrasado'))).toEqual(['/painel/devolucao', 'i1']);
    expect(destinoQrResponsavel(item('disponivel'))).toEqual(['/painel/inventario', 'i1']);
    expect(destinoQrResponsavel(item('solicitado'))).toEqual(['/painel/inventario', 'i1']);
  });
});
