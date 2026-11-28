/**
 * Preço do Protem pelo tamanho do acervo (calculadora da landing).
 *
 * O preço acompanha o volume de dados de cada escola: quantos itens o acervo tem (e, junto,
 * quantos usuários cabem). Os pontos abaixo são os pacotes de exemplo do pitch; entre um e
 * outro o valor cresce em linha reta, para não haver salto entre "499" e "501" itens.
 * Para mudar os valores, mexa só em PONTOS.
 */
export interface PontoDePreco {
  itens: number;
  preco: number;
  usuarios: number;
  porte: string;
}

export const PONTOS: readonly PontoDePreco[] = [
  {itens: 100, preco: 2400, usuarios: 50, porte: 'Pequeno porte'},
  {itens: 500, preco: 4200, usuarios: 300, porte: 'Médio porte'},
  {itens: 2000, preco: 7500, usuarios: 1000, porte: 'Grande porte'},
];

export const MIN_ITENS = 20;
export const MAX_ITENS = PONTOS[PONTOS.length - 1].itens;
export const MENTORIA = {preco: 250, detalhe: '2 sessões online de 45 minutos'};

export interface Orcamento {
  itens: number;
  preco: number;
  porItem: number;
  usuarios: number;
  porte: string;
}

const arredondar = (valor: number, passo: number) => Math.round(valor / passo) * passo;

/** Garante um número inteiro dentro da faixa da calculadora. */
export function limitarItens(itens: number): number {
  if (!Number.isFinite(itens)) return MIN_ITENS;
  return Math.min(MAX_ITENS, Math.max(MIN_ITENS, Math.round(itens)));
}

/** Preço, usuários incluídos e porte para uma quantidade de itens. */
export function calcularOrcamento(itensInformados: number): Orcamento {
  const itens = limitarItens(itensInformados);
  const primeiro = PONTOS[0];

  // Até o primeiro ponto vale o valor mínimo
  if (itens <= primeiro.itens) {
    return {itens, preco: primeiro.preco, porItem: primeiro.preco / itens, usuarios: primeiro.usuarios, porte: primeiro.porte};
  }

  const fim = PONTOS.findIndex((p) => itens <= p.itens);
  const b = PONTOS[fim];
  const a = PONTOS[fim - 1];
  const t = (itens - a.itens) / (b.itens - a.itens);
  const preco = arredondar(a.preco + t * (b.preco - a.preco), 50);
  const usuarios = arredondar(a.usuarios + t * (b.usuarios - a.usuarios), 10);
  return {itens, preco, porItem: preco / itens, usuarios, porte: b.porte};
}

/*
 * A barra é logarítmica: a maioria das escolas tem poucas centenas de itens, então o começo
 * da barra precisa de mais espaço que o fim. A posição vai de 0 a POSICOES.
 */
export const POSICOES = 1000;

/** Arredonda para um número "redondo" conforme o tamanho (25, 140, 650...). */
function numeroRedondo(itens: number): number {
  const passo = itens < 100 ? 5 : itens < 500 ? 10 : 50;
  return limitarItens(arredondar(itens, passo));
}

export function itensDaPosicao(posicao: number): number {
  const p = Math.min(POSICOES, Math.max(0, posicao)) / POSICOES;
  return numeroRedondo(MIN_ITENS * Math.pow(MAX_ITENS / MIN_ITENS, p));
}

export function posicaoDosItens(itens: number): number {
  const i = limitarItens(itens);
  return Math.round((Math.log(i / MIN_ITENS) / Math.log(MAX_ITENS / MIN_ITENS)) * POSICOES);
}

const reais = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL', maximumFractionDigits: 0});
const centavos = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL', minimumFractionDigits: 2});
const inteiro = new Intl.NumberFormat('pt-BR');

export const formatarReais = (valor: number) => reais.format(valor);
export const formatarCentavos = (valor: number) => centavos.format(valor);
export const formatarInteiro = (valor: number) => inteiro.format(valor);
