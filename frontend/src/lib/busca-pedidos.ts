/** Minúsculas e sem acento: "Câmera" e "camera" se encontram. */
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Filtro da busca em Pedidos: diz se um pedido ou empréstimo combina com o termo pelo item
 * (nome ou patrimônio) ou pela pessoa, sem diferenciar maiúsculas nem acentos.
 * Termo vazio devolve null: não há filtro e tudo aparece.
 */
export function filtroDeBusca(
  termo: string,
  itens: readonly {id: string; nome: string; patrimonio: string}[],
  pessoas: readonly {id: string; nome: string}[],
): ((itemId: string, pessoaId: string) => boolean) | null {
  const busca = normalizar(termo);
  if (!busca) return null;
  const item = new Map(itens.map((i) => [i.id, normalizar(`${i.nome} ${i.patrimonio}`)]));
  const pessoa = new Map(pessoas.map((p) => [p.id, normalizar(p.nome)]));
  return (itemId, pessoaId) => (item.get(itemId) ?? '').includes(busca) || (pessoa.get(pessoaId) ?? '').includes(busca);
}
