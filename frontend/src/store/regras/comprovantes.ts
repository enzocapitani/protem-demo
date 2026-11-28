import {ReferenciaComprovante, encontrarComprovante, lerCodigoComprovante} from '../../lib/comprovante';
import {EventoAuditoria} from '../../types/models';
import {ProtemState, Transicao, novoEvento} from '../estado';

/** Resultado da consulta de um código: o comprovante (se existe) e as validações anteriores. */
export interface ConsultaComprovante {
  /** O código já no formato XXXX-XXXX-XXXX; null se o texto nem parece um código. */
  codigo: string | null;
  comprovante?: ReferenciaComprovante;
  /** Validações já registradas para este código, da mais recente para a mais antiga. */
  validacoes: EventoAuditoria[];
}

const ROTULO_TIPO = {retirada: 'Comprovante de retirada', devolucao: 'Comprovante de devolução'} as const;

/** Validações registradas de um código (o código fica no detalhe do evento). */
export function validacoesDoCodigo(s: ProtemState, codigo: string): EventoAuditoria[] {
  return s.auditoria.filter((e) => e.tipo === 'comprovante_validado' && e.detalhe?.endsWith(codigo));
}

/** Só consulta: não muda nada. A tela mostra os dados gravados para o responsável comparar com o papel. */
export function consultarComprovante(s: ProtemState, texto: string): ConsultaComprovante {
  const codigo = lerCodigoComprovante(texto);
  if (!codigo) return {codigo: null, validacoes: []};
  return {codigo, comprovante: encontrarComprovante(s.emprestimos, codigo), validacoes: validacoesDoCodigo(s, codigo)};
}

/**
 * O responsável conferiu o papel com os dados da tela e confirmou: fica registrado na auditoria
 * (quem validou, quando e qual comprovante). Validar não muda o empréstimo nem "gasta" o comprovante.
 */
export function registrarValidacao(
  s: ProtemState,
  texto: string,
  responsavelId: string,
): Transicao<{sucesso: boolean; mensagem: string}> {
  const {codigo, comprovante} = consultarComprovante(s, texto);
  if (!codigo || !comprovante) {
    return {estado: s, resultado: {sucesso: false, mensagem: 'Comprovante não encontrado. Confira o código.'}};
  }
  const evento = novoEvento('comprovante_validado', s.agora, comprovante.usuarioId, {
    autorId: responsavelId,
    itemId: comprovante.itemId,
    detalhe: `${ROTULO_TIPO[comprovante.tipo]} ${codigo}`,
  });
  return {
    estado: {...s, auditoria: [evento, ...s.auditoria]},
    resultado: {sucesso: true, mensagem: 'Validação registrada no histórico.'},
  };
}
