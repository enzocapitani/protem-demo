import {rotuloCategoriaAvaria} from '../store/regras/avaria';
import {Categoria, Emprestimo, EventoAuditoria, Item, Ocorrencia, Usuario} from '../types/models';
import {formatDateShort, formatDateTime} from './date-utils';
import {plural} from './categoria-utils';

export type TipoComprovante = 'retirada' | 'devolucao';

/**
 * O que vai no comprovante, já em texto, no formato de um comprovante de Pix:
 * a confirmação no topo, o item em destaque, os detalhes em seções e o código de autenticação.
 * A tela (ComprovanteCartao) e o PDF (lib/pdf.ts) só desenham isto.
 */
export interface DocumentoComprovante {
  tipo: TipoComprovante;
  /** "Retirada confirmada" ou "Devolução confirmada". */
  titulo: string;
  /** Data e hora da retirada ou da devolução. */
  quando: string;
  item: {nome: string; patrimonio: string; categoria: string};
  /** Seções de "rótulo: valor", na ordem do papel. */
  secoes: {titulo: string; linhas: [string, string][]}[];
  /** Destaque quando algo saiu do normal (atraso, avaria). */
  alerta?: string;
  observacao: string;
  /** Código de autenticação, no formato XXXX-XXXX-XXXX. */
  codigo: string;
  /** O que vai no QR: o endereço da validação (ou só o código, sem endereço). */
  qr: string;
  geradoEm: string;
  arquivo: string;
}

export interface DadosComprovante {
  emprestimo: Emprestimo;
  itens: readonly Item[];
  categorias: readonly Categoria[];
  usuarios: readonly Usuario[];
  ocorrencias: readonly Ocorrencia[];
  auditoria: readonly EventoAuditoria[];
  agora: Date;
  /** Endereço do site (ex.: https://protem.app), para o QR abrir a validação. */
  origem?: string;
}

const ROTULO_PERFIL: Record<Usuario['perfil'], string> = {
  aluno: 'Aluno',
  professor: 'Professor',
  responsavel: 'Responsável pelo acervo',
};

/** Sem 0/O e 1/I, para ninguém confundir ao digitar. 32 símbolos = 5 bits cada. */
const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const TAMANHO_CODIGO = 12;

/** Hash de 32 bits (FNV-1a com mistura final), sem dependência e igual em qualquer navegador. */
function hash32(texto: string, semente: number): number {
  let h = (0x811c9dc5 ^ semente) >>> 0;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Código de autenticação do comprovante. Sai dos dados do empréstimo, então o mesmo
 * comprovante tem sempre o mesmo código, e muda se o tipo, a pessoa, o item ou as datas mudarem.
 * Não é guardado: a validação recalcula e procura (veja encontrarComprovante).
 */
export function codigoAutenticacao(tipo: TipoComprovante, emp: Emprestimo): string {
  const base = [tipo, emp.id, emp.itemId, emp.usuarioId, emp.retiradoEm, tipo === 'devolucao' ? (emp.devolvidoEm ?? '') : ''].join('|');
  // Dois hashes com sementes diferentes: 64 bits, dos quais usamos 60 (12 símbolos)
  const partes = [hash32(base, 0x9e3779b9), hash32(base, 0x7f4a7c15)];
  let simbolos = '';
  for (const parte of partes) {
    for (let i = 0; i < 6; i++) simbolos += ALFABETO[(parte >>> (i * 5)) & 31];
  }
  return formatarCodigo(simbolos);
}

/** "7F3K92QXM4TB" → "7F3K-92QX-M4TB". */
function formatarCodigo(simbolos: string): string {
  return simbolos.match(/.{1,4}/g)!.join('-');
}

/**
 * Lê o que a pessoa digitou ou o que o leitor de QR leu: o código (com ou sem traços, minúsculo)
 * ou o endereço da validação com ?codigo=. Devolve o código no formato XXXX-XXXX-XXXX, ou null.
 */
export function lerCodigoComprovante(texto: string): string | null {
  let bruto = (texto ?? '').trim();
  const parametro = bruto.match(/[?&]codigo=([^&#\s]+)/i);
  if (parametro) bruto = decodeURIComponent(parametro[1]);
  const simbolos = bruto.toUpperCase().replace(/[\s-]/g, '');
  if (simbolos.length !== TAMANHO_CODIGO) return null;
  if ([...simbolos].some((c) => !ALFABETO.includes(c))) return null;
  return formatarCodigo(simbolos);
}

/** Endereço que o QR abre: a tela de validação do responsável, já com o código. */
export function enderecoValidacao(codigo: string, origem?: string): string {
  return origem ? `${origem.replace(/\/$/, '')}/painel/validar-comprovante?codigo=${codigo}` : codigo;
}

/** O comprovante de devolução só existe depois que o item voltou. */
export function podeEmitir(tipo: TipoComprovante, emprestimo: Emprestimo): boolean {
  return tipo === 'retirada' || Boolean(emprestimo.devolvidoEm);
}

/** Um comprovante que existe: de retirada (todo empréstimo) ou de devolução (os devolvidos). */
export interface ReferenciaComprovante {
  tipo: TipoComprovante;
  emprestimoId: string;
  itemId: string;
  usuarioId: string;
  /** Data da retirada ou da devolução. */
  em: string;
  codigo: string;
}

/** Todos os comprovantes dos empréstimos dados, do mais recente para o mais antigo. */
export function listarComprovantes(emprestimos: readonly Emprestimo[]): ReferenciaComprovante[] {
  const lista: ReferenciaComprovante[] = [];
  for (const emp of emprestimos) {
    const base = {emprestimoId: emp.id, itemId: emp.itemId, usuarioId: emp.usuarioId};
    lista.push({...base, tipo: 'retirada', em: emp.retiradoEm, codigo: codigoAutenticacao('retirada', emp)});
    if (emp.devolvidoEm) {
      lista.push({...base, tipo: 'devolucao', em: emp.devolvidoEm, codigo: codigoAutenticacao('devolucao', emp)});
    }
  }
  return lista.sort((a, b) => b.em.localeCompare(a.em));
}

/** Procura o comprovante pelo código (já lido por lerCodigoComprovante). */
export function encontrarComprovante(emprestimos: readonly Emprestimo[], codigo: string): ReferenciaComprovante | undefined {
  return listarComprovantes(emprestimos).find((c) => c.codigo === codigo);
}

export function montarComprovante(tipo: TipoComprovante, d: DadosComprovante): DocumentoComprovante {
  const {emprestimo: emp} = d;
  const item = d.itens.find((i) => i.id === emp.itemId);
  const categoria = d.categorias.find((c) => c.id === item?.categoriaId);
  const pessoa = d.usuarios.find((u) => u.id === emp.usuarioId);
  const nome = (id?: string) => d.usuarios.find((u) => u.id === id)?.nome ?? 'Responsável pelo acervo';
  const codigo = codigoAutenticacao(tipo, emp);

  const comum = {
    tipo,
    item: {
      nome: item?.nome ?? 'Item removido',
      patrimonio: item?.patrimonio ?? '-',
      categoria: categoria?.nome ?? '-',
    },
    codigo,
    qr: enderecoValidacao(codigo, d.origem),
    geradoEm: formatDateTime(d.agora),
    arquivo: `protem-comprovante-${tipo === 'retirada' ? 'retirada' : 'devolucao'}-${codigo.toLowerCase()}.pdf`,
  };
  const secaoPessoa = {
    titulo: 'Quem pegou',
    linhas: [
      ['Nome', pessoa?.nome ?? 'Pessoa removida'],
      ['Matrícula', pessoa?.matricula || '-'],
      ['Perfil', pessoa ? ROTULO_PERFIL[pessoa.perfil] : '-'],
    ] as [string, string][],
  };
  const linhasRetirada: [string, string][] = [
    ['Retirado em', formatDateTime(emp.retiradoEm)],
    ['Registrado por', nome(emp.registradoPor)],
    ['Devolver até', formatDateShort(emp.devolucaoPrevista)],
  ];

  if (tipo === 'retirada') {
    return {
      ...comum,
      titulo: 'Retirada confirmada',
      quando: formatDateTime(emp.retiradoEm),
      secoes: [secaoPessoa, {titulo: 'Retirada', linhas: linhasRetirada}],
      observacao:
        'O prazo começou a contar na retirada. Para devolver, mostre o código de devolução ao responsável pelo acervo.',
    };
  }

  // Quem recebeu: o evento de devolução gravado no mesmo instante
  const evento = d.auditoria.find(
    (e) => (e.tipo === 'devolucao' || e.tipo === 'devolucao_avaria') && e.itemId === emp.itemId && e.em === emp.devolvidoEm,
  );
  const avaria = d.ocorrencias.find((o) => o.emprestimoId === emp.id);
  const prazo = emp.diasAtraso > 0 ? `Com ${plural(emp.diasAtraso, 'dia')} de atraso` : 'No prazo';
  const alertas = [emp.diasAtraso > 0 ? prazo : '', avaria ? `Com avaria: ${rotuloCategoriaAvaria(avaria.categoria)}` : '']
    .filter(Boolean)
    .join(' · ');

  return {
    ...comum,
    titulo: 'Devolução confirmada',
    quando: emp.devolvidoEm ? formatDateTime(emp.devolvidoEm) : '-',
    secoes: [
      secaoPessoa,
      {
        titulo: 'Devolução',
        linhas: [
          ['Devolvido em', emp.devolvidoEm ? formatDateTime(emp.devolvidoEm) : '-'],
          ['Recebido por', nome(evento?.autorId)],
          ['Prazo', prazo],
          ['Estado do item', avaria ? `Com avaria: ${rotuloCategoriaAvaria(avaria.categoria)}` : 'Sem avaria'],
        ],
      },
      {titulo: 'Retirada', linhas: linhasRetirada},
    ],
    alerta: alertas || undefined,
    observacao: avaria
      ? 'O item voltou com avaria, foi para a manutenção e a ocorrência ficou registrada no histórico do item e da pessoa.'
      : 'O item voltou ao acervo. Este comprovante encerra o empréstimo.',
  };
}

