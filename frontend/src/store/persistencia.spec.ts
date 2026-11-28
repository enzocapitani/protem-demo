import {estadoDeTeste} from './regras/estado-de-teste';
import {carregarEstado, observarOutrasAbas, salvarEstado} from './persistencia';

describe('persistência no navegador', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('sem nada salvo, começa do seed', () => {
    const {estado, doSeed} = carregarEstado();
    expect(doSeed).toBe(true);
    expect(estado.itens.length).toBeGreaterThan(0);
  });

  it('grava em protem-demo:v1 e lê de volta', () => {
    const s = estadoDeTeste({usuarioLogadoId: 'aluna'});
    expect(salvarEstado(s)).toBe('ok');
    expect(localStorage.getItem('protem-demo:v1')).not.toBeNull();
    expect(carregarEstado()).toEqual({estado: s, doSeed: false});
  });

  it('não lê nem apaga os dados do Protem completo aberto no mesmo endereço', () => {
    localStorage.setItem('protem:v4', JSON.stringify(estadoDeTeste({usuarioLogadoId: 'resp'})));
    expect(carregarEstado().doSeed).toBe(true);

    salvarEstado(estadoDeTeste());
    expect(localStorage.getItem('protem:v4')).not.toBeNull();
  });

  it.each([
    ['JSON inválido', '{quebrado'],
    ['null', 'null'],
    ['lista faltando', JSON.stringify({...estadoDeTeste(), itens: undefined})],
    ['sem auditoria', JSON.stringify({...estadoDeTeste(), auditoria: undefined})],
    ['relógio inválido', JSON.stringify({...estadoDeTeste(), agora: 'ontem'})],
    ['política desconhecida', JSON.stringify({...estadoDeTeste(), configuracao: {politicaAtraso: 'x'}})],
  ])('dados corrompidos (%s) voltam para o seed', (_caso, texto) => {
    localStorage.setItem('protem-demo:v1', texto);
    expect(carregarEstado().doSeed).toBe(true);
  });

  describe('outras abas', () => {
    const avisar = (key: string, newValue: string | null) =>
      window.dispatchEvent(new StorageEvent('storage', {key, newValue}));

    it('recebe o estado que outra aba gravou', () => {
      const recebidos: unknown[] = [];
      const parar = observarOutrasAbas((estado) => recebidos.push(estado));
      const s = estadoDeTeste({usuarioLogadoId: 'resp'});
      avisar('protem-demo:v1', JSON.stringify(s));
      parar();
      expect(recebidos).toEqual([s]);
    });

    it('ignora outras chaves, remoção e dados corrompidos; para de ouvir quando pedido', () => {
      const recebidos: unknown[] = [];
      const parar = observarOutrasAbas((estado) => recebidos.push(estado));
      avisar('outra-chave', JSON.stringify(estadoDeTeste()));
      avisar('protem-demo:v1', null);
      avisar('protem-demo:v1', '{quebrado');
      parar();
      avisar('protem-demo:v1', JSON.stringify(estadoDeTeste()));
      expect(recebidos).toEqual([]);
    });
  });

  it('informa cota cheia sem lançar erro', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    expect(salvarEstado(estadoDeTeste())).toBe('cota');
  });
});
