import {Ocorrencia} from '../../types/models';
import {alterarPoliticaAtraso, motivoParaNaoRemoverItem, removerItem, resolverOcorrencia} from './acervo';
import {aprovarUsuario, bloquearUsuario, login, reativarUsuario, recusarUsuario} from './contas';
import {registrarDevolucao} from './emprestimos';
import {pendenciasDeManutencao} from './manutencao';
import {executarRotinaAutomatica} from './rotina';
import {AGORA, buscar, em, emprestimo, estadoDeTeste, item, usuario} from './estado-de-teste';

/** Testes das correções de consistência entre regras, telas e rotina automática. */

function ocorrencia(id: string, itemId: string, mudanca: Partial<Ocorrencia> = {}): Ocorrencia {
  return {
    id,
    itemId,
    usuarioId: 'aluna',
    descricao: 'Tela trincada',
    categoria: 'estetica',
    status: 'aberta',
    criadoEm: AGORA.toISOString(),
    ...mudanca,
  };
}

/** Aluna com o item a1 atrasado (prazo era 14/10, relógio em 15/10). */
function comItemAtrasado(politica: 'simples' | 'intermediaria' | 'rigida', status: 'ativa' | 'bloqueada' = 'bloqueada') {
  return estadoDeTeste({
    configuracao: {politicaAtraso: politica},
    usuarios: [usuario('resp', {perfil: 'responsavel'}), usuario('aluna', {status})],
    itens: [item('a1', 'cat-a', {status: 'atrasado'}), item('b1', 'cat-b')],
    emprestimos: [emprestimo('e1', 'a1', {devolucaoPrevista: '2026-10-14', diasAtraso: 1, codigoDevolucao: 'ABC234'})],
  });
}

describe('remover item', () => {
  it('não remove item em manutenção com avaria em aberto (a pendência ficaria sem item)', () => {
    const s = estadoDeTeste({
      itens: [item('a1', 'cat-a', {status: 'manutencao'})],
      ocorrencias: [ocorrencia('o1', 'a1')],
    });
    const {estado, resultado} = removerItem(s, 'a1');
    expect(resultado.sucesso).toBe(false);
    expect(estado).toBe(s);
    expect(pendenciasDeManutencao(estado.ocorrencias)).toBe(1);
  });

  it('não remove item pedido, reservado ou emprestado', () => {
    for (const status of ['solicitado', 'reservado', 'emprestado', 'atrasado', 'encaminhado'] as const) {
      const s = estadoDeTeste({itens: [item('a1', 'cat-a', {status})]});
      expect(motivoParaNaoRemoverItem(s, 'a1')).not.toBeNull();
      expect(removerItem(s, 'a1').estado).toBe(s);
    }
  });

  it('remove item disponível, e em manutenção sem ocorrência aberta', () => {
    const disponivel = removerItem(estadoDeTeste(), 'a1');
    expect(disponivel.resultado.sucesso).toBe(true);
    expect(disponivel.estado.itens.some((i) => i.id === 'a1')).toBe(false);

    const s = estadoDeTeste({
      itens: [item('a1', 'cat-a', {status: 'manutencao'})],
      ocorrencias: [ocorrencia('o1', 'a1', {status: 'resolvida'})],
    });
    expect(removerItem(s, 'a1').resultado.sucesso).toBe(true);
  });
});

describe('reativar conta com item em atraso', () => {
  it('intermediária e rígida: não reativa (a rotina bloquearia de novo)', () => {
    for (const politica of ['intermediaria', 'rigida'] as const) {
      const s = comItemAtrasado(politica);
      const {estado, resultado} = reativarUsuario(s, 'aluna', 'resp', 'Conversou comigo');
      expect(resultado.sucesso).toBe(false);
      expect(resultado.mensagem).toContain('atraso');
      expect(estado).toBe(s);
    }
  });

  it('simples: reativa, e a rotina não bloqueia de novo', () => {
    const {estado, resultado} = reativarUsuario(comItemAtrasado('simples'), 'aluna', 'resp', 'Conversou comigo');
    expect(resultado.sucesso).toBe(true);
    const depois = executarRotinaAutomatica({...estado, agora: em(2026, 10, 16, 10)}, new Date(2026, 9, 16, 10));
    expect(buscar.usuario(depois, 'aluna').status).toBe('ativa');
  });

  it('sem atraso, reativa normalmente', () => {
    const s = estadoDeTeste();
    const bloqueada = bloquearUsuario(s, 'aluna', 'resp', 'Teste').estado;
    expect(reativarUsuario(bloqueada, 'aluna', 'resp', 'Resolvido').resultado.sucesso).toBe(true);
  });
});

describe('trocar a política de atraso', () => {
  it('para simples: desbloqueia quem foi bloqueado automaticamente, com auditoria', () => {
    const s = comItemAtrasado('rigida');
    const estado = alterarPoliticaAtraso(s, 'simples', 'resp');
    expect(estado.configuracao.politicaAtraso).toBe('simples');
    expect(buscar.usuario(estado, 'aluna').status).toBe('ativa');
    expect(estado.auditoria[0]).toMatchObject({tipo: 'conta_reativada', afetadoId: 'aluna', autorId: 'resp'});
    expect(estado.notificacoes.some((n) => n.usuarioId === 'aluna' && n.mensagem.includes('desbloqueada'))).toBe(true);
  });

  it('para simples: bloqueio manual continua', () => {
    const s = comItemAtrasado('rigida');
    const manual = {
      ...s,
      usuarios: s.usuarios.map((u) =>
        u.id === 'aluna' ? {...u, restricaoManual: {motivo: 'Dano', porId: 'resp', em: s.agora}} : u,
      ),
    };
    expect(buscar.usuario(alterarPoliticaAtraso(manual, 'simples'), 'aluna').status).toBe('bloqueada');
  });

  it('para intermediária: bloqueia na hora quem está com item atrasado', () => {
    const s = comItemAtrasado('simples', 'ativa');
    const estado = alterarPoliticaAtraso(s, 'intermediaria', 'resp');
    expect(buscar.usuario(estado, 'aluna').status).toBe('bloqueada');
  });

  it('mesma política: não muda nada', () => {
    const s = comItemAtrasado('rigida');
    expect(alterarPoliticaAtraso(s, 'rigida')).toBe(s);
  });
});

describe('aviso da devolução na política intermediária', () => {
  it('não diz "continua bloqueada" de quem não está bloqueado', () => {
    const s = estadoDeTeste({
      configuracao: {politicaAtraso: 'intermediaria'},
      itens: [item('a1', 'cat-a', {status: 'atrasado'}), item('b1', 'cat-b', {status: 'atrasado'})],
      emprestimos: [
        emprestimo('e1', 'a1', {devolucaoPrevista: '2026-10-14', diasAtraso: 1}),
        emprestimo('e2', 'b1', {devolucaoPrevista: '2026-10-14', diasAtraso: 1}),
      ],
    });
    const {resultado} = registrarDevolucao(s, 'e1', false, undefined, 'resp');
    expect(resultado.sucesso).toBe(true);
    expect(resultado.mensagem).not.toContain('continua bloqueada');
  });
});

describe('aprovar e recusar cadastro', () => {
  it('só valem para conta pendente', () => {
    const bloqueada = estadoDeTeste({
      usuarios: [usuario('resp', {perfil: 'responsavel'}), usuario('aluna', {status: 'bloqueada'})],
    });
    expect(aprovarUsuario(bloqueada, 'aluna', 'resp')).toBe(bloqueada);
    expect(recusarUsuario(bloqueada, 'aluna', 'Motivo', 'resp')).toBe(bloqueada);
  });

  it('o motivo da recusa vai limpo para a notificação e a auditoria', () => {
    const s = estadoDeTeste({usuarios: [usuario('resp', {perfil: 'responsavel'}), usuario('aluna', {status: 'pendente'})]});
    const estado = recusarUsuario(s, 'aluna', '  Matrícula inválida  ', 'resp');
    expect(estado.notificacoes[0].mensagem).toContain('Motivo: Matrícula inválida');
    expect(estado.notificacoes[0].mensagem).not.toContain('  ');
    expect(estado.auditoria[0].motivo).toBe('Matrícula inválida');
  });
});

describe('senha no login', () => {
  const s = estadoDeTeste({usuarios: [usuario('resp', {perfil: 'responsavel'}), usuario('aluna', {senha: 'minhaSenha'})]});

  it('aceita a senha cadastrada e a senha padrão da demonstração', () => {
    expect(login(s, 'aluna', 'minhaSenha').resultado.sucesso).toBe(true);
    expect(login(s, 'aluna', '123456').resultado.sucesso).toBe(true);
  });

  it('recusa senha vazia e a antiga "123"', () => {
    expect(login(s, 'aluna', '').resultado.sucesso).toBe(false);
    expect(login(s, 'aluna').resultado.sucesso).toBe(false);
    expect(login(s, 'aluna', '123').resultado.sucesso).toBe(false);
  });
});

describe('auditoria do conserto', () => {
  it('só diz que voltou ao catálogo quando voltou', () => {
    const s = estadoDeTeste({
      itens: [item('a1', 'cat-a', {status: 'manutencao'})],
      ocorrencias: [ocorrencia('o1', 'a1')],
    });
    expect(resolverOcorrencia(s, 'o1', true, 'resp').auditoria[0].detalhe).toContain('Voltou ao catálogo');
    const semVoltar = resolverOcorrencia(s, 'o1', false, 'resp');
    expect(semVoltar.auditoria[0].detalhe).not.toContain('Voltou ao catálogo');
    expect(buscar.item(semVoltar, 'a1').status).toBe('manutencao');
  });
});
