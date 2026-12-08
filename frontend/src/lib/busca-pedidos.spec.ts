import {filtroDeBusca} from './busca-pedidos';

describe('busca em Pedidos', () => {
  const itens = [
    {id: 'i1', nome: 'Câmera Canon', patrimonio: 'NX-0001'},
    {id: 'i2', nome: 'Tripé', patrimonio: 'NX-0002'},
    {id: 'i3', nome: 'Notebook Dell', patrimonio: 'NX-0003'},
  ];
  const pessoas = [
    {id: 'u1', nome: 'Ana Souza'},
    {id: 'u2', nome: 'Bruno Lima'},
    {id: 'u3', nome: 'Carla Antônia'},
  ];
  const pedidos = [
    {itemId: 'i1', pessoaId: 'u1'},
    {itemId: 'i2', pessoaId: 'u2'},
    {itemId: 'i3', pessoaId: 'u3'},
  ];
  const achados = (termo: string) => {
    const combina = filtroDeBusca(termo, itens, pessoas);
    return pedidos.filter((p) => !combina || combina(p.itemId, p.pessoaId)).map((p) => p.itemId);
  };

  it('sem termo, não filtra nada', () => {
    expect(filtroDeBusca('   ', itens, pessoas)).toBeNull();
    expect(achados('')).toEqual(['i1', 'i2', 'i3']);
  });

  it('acha pelo nome do item sem diferenciar acento nem maiúsculas', () => {
    expect(achados('CAMERA')).toEqual(['i1']);
  });

  it('acha pelo patrimônio e pelo nome da pessoa', () => {
    expect(achados('nx-0002')).toEqual(['i2']);
    expect(achados('antonia')).toEqual(['i3']);
  });

  it('item ou pessoa removidos não combinam', () => {
    expect(filtroDeBusca('ana', itens, pessoas)?.('sumiu', 'sumiu')).toBe(false);
  });

  it('sem nada que combine, não acha nada', () => {
    expect(achados('projetor')).toEqual([]);
  });
});
