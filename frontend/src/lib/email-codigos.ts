import {ProtemState} from '../store/estado';
import {formatDateShort} from './date-utils';

/** O que vai para POST /api/email/codigo: só nome, código e validade (e para quem). */
export interface EnvioCodigo {
  tipo: 'retirada' | 'devolucao';
  para: string;
  nome: string;
  codigo: string;
  validade: string;
}

/** "Ana Beatriz Moura" → "Ana Beatriz"; "Enzo" → "Enzo". */
export function primeiroESegundoNome(nome: string): string {
  return nome.trim().split(/\s+/).slice(0, 2).join(' ');
}

/**
 * Códigos que nasceram entre um estado e o seguinte:
 * - de retirada: pedido que acabou de ser aprovado (vale até o fim do dia, RN04);
 * - de devolução: empréstimo que acabou de começar (vale até a devolução).
 */
export function codigosNovos(antes: ProtemState, depois: ProtemState): EnvioCodigo[] {
  const pessoa = (id: string) => depois.usuarios.find((u) => u.id === id);
  const envios: EnvioCodigo[] = [];

  for (const sol of depois.solicitacoes) {
    if (sol.status !== 'aprovada' || !sol.codigoRetirada) continue;
    if (antes.solicitacoes.find((s) => s.id === sol.id)?.status === 'aprovada') continue;
    const u = pessoa(sol.solicitanteId);
    if (!u?.email) continue;
    envios.push({
      tipo: 'retirada',
      para: u.email,
      nome: primeiroESegundoNome(u.nome),
      codigo: sol.codigoRetirada,
      validade: `hoje, ${formatDateShort(sol.avaliadoEm ?? depois.agora)}, até 23h59`,
    });
  }

  const idsAntes = new Set(antes.emprestimos.map((e) => e.id));
  for (const emp of depois.emprestimos) {
    if (idsAntes.has(emp.id) || emp.devolvidoEm || !emp.codigoDevolucao) continue;
    const u = pessoa(emp.usuarioId);
    if (!u?.email) continue;
    envios.push({
      tipo: 'devolucao',
      para: u.email,
      nome: primeiroESegundoNome(u.nome),
      codigo: emp.codigoDevolucao,
      validade: `até a devolução do item, prevista para ${formatDateShort(emp.devolucaoPrevista)}`,
    });
  }

  return envios;
}
