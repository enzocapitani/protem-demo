import {getInitialDemoState} from '../store/demo-data';
import {garantirCodigos} from '../store/regras/codigos';
import {aprovarPedido} from '../store/regras/solicitacoes';
import {registrarRetirada} from '../store/regras/emprestimos';
import {codigosNovos, primeiroESegundoNome} from './email-codigos';
import {formatDateShort} from './date-utils';

describe('e-mail dos códigos', () => {
  const seed = garantirCodigos(getInitialDemoState());
  const responsavel = seed.usuarios.find((u) => u.perfil === 'responsavel')!;

  it('usa só o primeiro e o segundo nome', () => {
    expect(primeiroESegundoNome('Ana Beatriz Moura')).toBe('Ana Beatriz');
    expect(primeiroESegundoNome('  Enzo  ')).toBe('Enzo');
  });

  it('manda o código de retirada quando o pedido é aprovado, válido até o fim do dia', () => {
    const pedido = seed.solicitacoes.find((s) => s.status === 'pendente')!;
    const pessoa = seed.usuarios.find((u) => u.id === pedido.solicitanteId)!;
    const {estado} = aprovarPedido(seed, pedido.id, responsavel.id);
    const codigo = estado.solicitacoes.find((s) => s.id === pedido.id)!.codigoRetirada!;

    expect(codigosNovos(seed, estado)).toEqual([
      {
        tipo: 'retirada',
        para: pessoa.email,
        nome: primeiroESegundoNome(pessoa.nome),
        codigo,
        validade: `hoje, ${formatDateShort(seed.agora)}, até 23h59`,
      },
    ]);
  });

  it('manda o código de devolução quando o item é retirado', () => {
    // Igor tem um pedido aprovado com o código K7PM4X
    const pedido = seed.solicitacoes.find((s) => s.status === 'aprovada' && s.codigoRetirada === 'K7PM4X')!;
    const {estado, resultado} = registrarRetirada(seed, pedido.itemId, responsavel.id, 'K7PM4X');
    expect(resultado.sucesso).toBe(true);
    const emp = estado.emprestimos.find((e) => e.solicitacaoId === pedido.id)!;

    const envios = codigosNovos(seed, estado);
    expect(envios).toHaveLength(1);
    expect(envios[0]).toMatchObject({
      tipo: 'devolucao',
      codigo: emp.codigoDevolucao,
      validade: `até a devolução do item, prevista para ${formatDateShort(emp.devolucaoPrevista)}`,
    });
  });

  it('não manda nada quando nenhum código nasceu', () => {
    expect(codigosNovos(seed, seed)).toEqual([]);
    const pedido = seed.solicitacoes.find((s) => s.status === 'pendente')!;
    const {estado} = aprovarPedido(seed, pedido.id, responsavel.id);
    // Aprovado de novo (outra ação qualquer depois): o código já existia
    expect(codigosNovos(estado, estado)).toEqual([]);
  });
});
