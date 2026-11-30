import {Item} from '../types/models';

/**
 * O QR da etiqueta do item é um endereço (/qr/<código>): lido pela câmera do celular, abre o
 * Protem direto no item. No Leitor (R4), o mesmo QR (ou o código digitado) cai na mesma regra.
 */

/** Endereço que o QR da etiqueta abre. Sem origem (fora do navegador), fica só o código. */
export function enderecoQrItem(codigo: string, origem?: string): string {
  return origem ? `${origem.replace(/\/$/, '')}/qr/${encodeURIComponent(codigo)}` : codigo;
}

/** Tira o código do item de um texto lido: o endereço da etiqueta nova ou o código puro (etiqueta antiga). */
export function lerCodigoItem(texto: string): string {
  const bruto = (texto ?? '').trim();
  const endereco = bruto.match(/\/qr\/([^/?#\s]+)/i);
  return (endereco ? decodeURIComponent(endereco[1]) : bruto).trim().toUpperCase();
}

/** O item pelo código QR ou pelo patrimônio, sem diferença de maiúsculas. */
export function acharItemPorCodigo(itens: readonly Item[], texto: string): Item | undefined {
  const codigo = lerCodigoItem(texto);
  if (!codigo) return undefined;
  return itens.find((i) => i.codigoQr.toUpperCase() === codigo || i.patrimonio.toUpperCase() === codigo);
}

/**
 * Para onde o QR leva o responsável: com retirada a confirmar (item reservado), a retirada;
 * com o item emprestado ou atrasado, a devolução; em qualquer outra situação, a ficha do item.
 */
export function destinoQrResponsavel(item: Item): string[] {
  if (item.status === 'reservado') return ['/painel/retirada', item.id];
  if (item.status === 'emprestado' || item.status === 'atrasado') return ['/painel/devolucao', item.id];
  return ['/painel/inventario', item.id];
}
