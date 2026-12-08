/**
 * Preparação dos testes (angular.json > test > setupFiles).
 *
 * O Node 25 em diante tem um localStorage próprio que, sem a opção --localstorage-file, fica
 * indefinido e esconde o do jsdom. Aqui o do jsdom volta para o lugar, e os testes rodam
 * igual no Node 24 e no 26.
 */
const jsdom = (globalThis as {jsdom?: {window: Window}}).jsdom;
if (jsdom) {
  for (const nome of ['localStorage', 'sessionStorage'] as const) {
    if (typeof globalThis[nome]?.clear !== 'function') {
      Object.defineProperty(globalThis, nome, {value: jsdom.window[nome], configurable: true, writable: true});
    }
  }
}
