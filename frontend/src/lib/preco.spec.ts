import {
  MAX_ITENS,
  MIN_ITENS,
  POSICOES,
  calcularOrcamento,
  itensDaPosicao,
  limitarItens,
  posicaoDosItens,
} from './preco';

describe('preço pelo tamanho do acervo', () => {
  it('bate com os pacotes de exemplo nos pontos', () => {
    expect(calcularOrcamento(100)).toMatchObject({preco: 2400, usuarios: 50, porte: 'Pequeno porte'});
    expect(calcularOrcamento(500)).toMatchObject({preco: 4200, usuarios: 300, porte: 'Médio porte'});
    expect(calcularOrcamento(2000)).toMatchObject({preco: 7500, usuarios: 1000, porte: 'Grande porte'});
  });

  it('cobra o valor mínimo até 100 itens', () => {
    expect(calcularOrcamento(30).preco).toBe(2400);
    expect(calcularOrcamento(30).porItem).toBeCloseTo(80);
  });

  it('cresce em linha reta entre dois pontos, arredondando para R$ 50', () => {
    // 300 itens: metade do caminho entre 100 (R$ 2.400) e 500 (R$ 4.200)
    expect(calcularOrcamento(300)).toMatchObject({preco: 3300, usuarios: 180, porte: 'Médio porte'});
  });

  it('não dá salto entre 499 e 501 itens', () => {
    expect(calcularOrcamento(501).preco - calcularOrcamento(499).preco).toBeLessThanOrEqual(50);
  });

  it('preço por item cai conforme o acervo cresce', () => {
    expect(calcularOrcamento(2000).porItem).toBeLessThan(calcularOrcamento(500).porItem);
    expect(calcularOrcamento(500).porItem).toBeLessThan(calcularOrcamento(100).porItem);
  });

  it('mantém a quantidade dentro da faixa', () => {
    expect(limitarItens(0)).toBe(MIN_ITENS);
    expect(limitarItens(99999)).toBe(MAX_ITENS);
    expect(limitarItens(Number.NaN)).toBe(MIN_ITENS);
    expect(limitarItens(42.6)).toBe(43);
  });

  it('a barra vai do mínimo ao máximo e volta para o mesmo lugar', () => {
    expect(itensDaPosicao(0)).toBe(MIN_ITENS);
    expect(itensDaPosicao(POSICOES)).toBe(MAX_ITENS);
    for (const itens of [20, 100, 350, 500, 1200, 2000]) {
      expect(itensDaPosicao(posicaoDosItens(itens))).toBe(itens);
    }
  });

  it('a barra dá números redondos', () => {
    for (let p = 0; p <= POSICOES; p += 37) {
      const itens = itensDaPosicao(p);
      const passo = itens < 100 ? 5 : itens < 500 ? 10 : 50;
      expect(itens % passo === 0 || itens === MAX_ITENS || itens === MIN_ITENS).toBe(true);
    }
  });
});
