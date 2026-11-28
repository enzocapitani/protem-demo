import {codigoAutenticacao} from '../../lib/comprovante';
import {getInitialDemoState} from '../demo-data';
import {garantirCodigos} from './codigos';
import {consultarComprovante, registrarValidacao} from './comprovantes';
import {registrarRetirada} from './emprestimos';

describe('validação de comprovante', () => {
  const seed = garantirCodigos(getInitialDemoState());
  const responsavel = seed.usuarios.find((u) => u.perfil === 'responsavel')!;
  const pedido = seed.solicitacoes.find((s) => s.status === 'aprovada' && s.codigoRetirada === 'K7PM4X')!;
  const {estado, resultado} = registrarRetirada(seed, pedido.itemId, responsavel.id, 'K7PM4X');
  const emp = estado.emprestimos.find((e) => e.id === resultado.emprestimoId)!;
  const codigo = codigoAutenticacao('retirada', emp);

  it('código válido: acha o comprovante, ainda sem validações', () => {
    const c = consultarComprovante(estado, codigo.toLowerCase());
    expect(c.codigo).toBe(codigo);
    expect(c.comprovante).toMatchObject({tipo: 'retirada', emprestimoId: emp.id, usuarioId: pedido.solicitanteId});
    expect(c.validacoes).toEqual([]);
  });

  it('código que não existe: não acha; texto que nem é código: avisa', () => {
    expect(consultarComprovante(estado, '2222-3333-4444')).toMatchObject({codigo: '2222-3333-4444', comprovante: undefined});
    expect(consultarComprovante(estado, 'abc').codigo).toBeNull();
  });

  it('registrar grava na auditoria quem validou, de quem é e qual comprovante; não mexe no empréstimo', () => {
    const t = registrarValidacao(estado, codigo, responsavel.id);
    expect(t.resultado.sucesso).toBe(true);
    const evento = t.estado.auditoria[0];
    expect(evento).toMatchObject({
      tipo: 'comprovante_validado',
      autorId: responsavel.id,
      afetadoId: pedido.solicitanteId,
      itemId: pedido.itemId,
      em: estado.agora,
    });
    expect(evento.detalhe).toContain(codigo);
    expect(t.estado.emprestimos).toBe(estado.emprestimos);
    expect(t.estado.itens).toBe(estado.itens);
  });

  it('conta as validações de cada código, sem misturar com outro comprovante', () => {
    let s = registrarValidacao(estado, codigo, responsavel.id).estado;
    s = registrarValidacao(s, codigo, responsavel.id).estado;
    expect(consultarComprovante(s, codigo).validacoes).toHaveLength(2);

    const outro = s.emprestimos.find((e) => e.id !== emp.id)!;
    expect(consultarComprovante(s, codigoAutenticacao('retirada', outro)).validacoes).toHaveLength(0);
  });

  it('código que não existe não registra nada', () => {
    const t = registrarValidacao(estado, '2222-3333-4444', responsavel.id);
    expect(t.resultado.sucesso).toBe(false);
    expect(t.estado).toBe(estado);
  });
});
