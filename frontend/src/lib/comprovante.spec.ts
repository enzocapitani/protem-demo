import {getInitialDemoState} from '../store/demo-data';
import {garantirCodigos} from '../store/regras/codigos';
import {registrarDevolucao, registrarRetirada} from '../store/regras/emprestimos';
import {ProtemState} from '../store/estado';
import {parseDate} from './date-utils';
import {
  codigoAutenticacao,
  encontrarComprovante,
  enderecoValidacao,
  lerCodigoComprovante,
  listarComprovantes,
  montarComprovante,
  podeEmitir,
} from './comprovante';

const dados = (s: ProtemState, emprestimoId: string) => ({
  emprestimo: s.emprestimos.find((e) => e.id === emprestimoId)!,
  itens: s.itens,
  categorias: s.categorias,
  usuarios: s.usuarios,
  ocorrencias: s.ocorrencias,
  auditoria: s.auditoria,
  agora: parseDate(s.agora),
});

const valor = (doc: ReturnType<typeof montarComprovante>, secao: string, rotulo: string) =>
  doc.secoes.find((b) => b.titulo === secao)?.linhas.find(([r]) => r === rotulo)?.[1];

describe('comprovante de retirada e devolução', () => {
  const seed = garantirCodigos(getInitialDemoState());
  const responsavel = seed.usuarios.find((u) => u.perfil === 'responsavel')!;
  // Igor tem um pedido aprovado com o código K7PM4X
  const pedido = seed.solicitacoes.find((s) => s.status === 'aprovada' && s.codigoRetirada === 'K7PM4X')!;
  const retirada = registrarRetirada(seed, pedido.itemId, responsavel.id, 'K7PM4X');
  const empId = retirada.resultado.emprestimoId!;
  const depoisDaRetirada = retirada.estado;
  const emp = depoisDaRetirada.emprestimos.find((e) => e.id === empId)!;

  it('código de autenticação: 12 símbolos sem 0/O/1/I, sempre o mesmo para o mesmo comprovante', () => {
    const codigo = codigoAutenticacao('retirada', emp);
    expect(codigo).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(codigoAutenticacao('retirada', {...emp})).toBe(codigo);
  });

  it('código muda com o tipo, o empréstimo e os dados gravados', () => {
    const devolvido = {...emp, devolvidoEm: '2026-11-20T10:00:00.000Z'};
    const codigos = new Set([
      codigoAutenticacao('retirada', emp),
      codigoAutenticacao('devolucao', devolvido),
      codigoAutenticacao('retirada', {...emp, id: 'outro'}),
      codigoAutenticacao('retirada', {...emp, usuarioId: 'outra-pessoa'}),
      codigoAutenticacao('retirada', {...emp, retiradoEm: '2026-01-01T10:00:00.000Z'}),
    ]);
    expect(codigos.size).toBe(5);
  });

  it('códigos de todos os empréstimos do seed são diferentes entre si', () => {
    const lista = listarComprovantes(seed.emprestimos);
    expect(new Set(lista.map((c) => c.codigo)).size).toBe(lista.length);
  });

  it('lê o código digitado de qualquer jeito, ou o endereço do QR', () => {
    const codigo = codigoAutenticacao('retirada', emp);
    expect(lerCodigoComprovante(codigo.toLowerCase())).toBe(codigo);
    expect(lerCodigoComprovante(` ${codigo.replace(/-/g, '')} `)).toBe(codigo);
    expect(lerCodigoComprovante(enderecoValidacao(codigo, 'https://protem.app/'))).toBe(codigo);
    expect(enderecoValidacao(codigo, 'https://protem.app/')).toBe(`https://protem.app/painel/validar-comprovante?codigo=${codigo}`);
    // Patrimônio, código de retirada e texto qualquer não são comprovante
    expect(lerCodigoComprovante('PT-0001')).toBeNull();
    expect(lerCodigoComprovante('K7PM4X')).toBeNull();
    expect(lerCodigoComprovante('0000-0000-0000')).toBeNull();
    expect(lerCodigoComprovante('')).toBeNull();
  });

  it('lista um comprovante de retirada por empréstimo e um de devolução por devolvido', () => {
    const lista = listarComprovantes(seed.emprestimos);
    const devolvidos = seed.emprestimos.filter((e) => e.devolvidoEm).length;
    expect(lista.length).toBe(seed.emprestimos.length + devolvidos);
    expect(lista.map((c) => c.em)).toEqual([...lista.map((c) => c.em)].sort().reverse());
  });

  it('encontra pelo código e não encontra código inventado', () => {
    const codigo = codigoAutenticacao('retirada', emp);
    expect(encontrarComprovante(depoisDaRetirada.emprestimos, codigo)).toMatchObject({tipo: 'retirada', emprestimoId: empId});
    expect(encontrarComprovante(depoisDaRetirada.emprestimos, '2222-2222-2222')).toBeUndefined();
  });

  it('retirada: item, pessoa, quem registrou e o prazo', () => {
    const doc = montarComprovante('retirada', dados(depoisDaRetirada, empId));
    const item = seed.itens.find((i) => i.id === pedido.itemId)!;
    const pessoa = seed.usuarios.find((u) => u.id === pedido.solicitanteId)!;

    expect(doc.titulo).toBe('Retirada confirmada');
    expect(doc.item.nome).toBe(item.nome);
    expect(doc.item.patrimonio).toBe(item.patrimonio);
    expect(doc.codigo).toBe(codigoAutenticacao('retirada', emp));
    expect(doc.alerta).toBeUndefined();
    expect(valor(doc, 'Quem pegou', 'Nome')).toBe(pessoa.nome);
    expect(valor(doc, 'Retirada', 'Registrado por')).toBe(responsavel.nome);
    expect(doc.secoes.map((b) => b.titulo)).not.toContain('Devolução');
    expect(doc.arquivo).toBe(`protem-comprovante-retirada-${doc.codigo.toLowerCase()}.pdf`);
    // Sem assinaturas: o código de autenticação faz esse papel
    expect(JSON.stringify(doc)).not.toMatch(/assinatura/i);
  });

  it('o QR leva à validação quando há endereço; sem endereço, leva só o código', () => {
    const doc = montarComprovante('retirada', {...dados(depoisDaRetirada, empId), origem: 'http://localhost:3000'});
    expect(doc.qr).toBe(`http://localhost:3000/painel/validar-comprovante?codigo=${doc.codigo}`);
    expect(montarComprovante('retirada', dados(depoisDaRetirada, empId)).qr).toBe(doc.codigo);
  });

  it('não traz dado pessoal além de nome e matrícula', () => {
    const doc = montarComprovante('retirada', dados(depoisDaRetirada, empId));
    const pessoa = seed.usuarios.find((u) => u.id === pedido.solicitanteId)!;
    const texto = JSON.stringify(doc);
    expect(texto).not.toContain(pessoa.email);
    if (pessoa.cpf) expect(texto).not.toContain(pessoa.cpf);
  });

  it('devolução só depois que o item voltou', () => {
    expect(podeEmitir('retirada', emp)).toBe(true);
    expect(podeEmitir('devolucao', emp)).toBe(false);
  });

  it('devolução sem avaria: quem recebeu, no prazo, sem avaria', () => {
    const {estado} = registrarDevolucao(depoisDaRetirada, empId, false, undefined, responsavel.id, {codigo: emp.codigoDevolucao});
    const doc = montarComprovante('devolucao', dados(estado, empId));
    expect(doc.titulo).toBe('Devolução confirmada');
    expect(valor(doc, 'Devolução', 'Recebido por')).toBe(responsavel.nome);
    expect(valor(doc, 'Devolução', 'Prazo')).toBe('No prazo');
    expect(valor(doc, 'Devolução', 'Estado do item')).toBe('Sem avaria');
  });

  it('devolução com avaria: diz o tipo e que o item foi para a manutenção', () => {
    const {estado, resultado} = registrarDevolucao(depoisDaRetirada, empId, true, 'Tela trincada', responsavel.id, {
      codigo: emp.codigoDevolucao,
      categoriaAvaria: 'quebrado',
    });
    expect(resultado.sucesso).toBe(true);
    const doc = montarComprovante('devolucao', dados(estado, empId));
    expect(valor(doc, 'Devolução', 'Estado do item')).toMatch(/^Com avaria: /);
    expect(doc.alerta).toMatch(/Com avaria/);
    expect(doc.observacao).toContain('manutenção');
  });
});
