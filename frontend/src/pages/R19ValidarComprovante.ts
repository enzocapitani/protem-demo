import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ComprovanteCartao} from '../components/comprovante-cartao/comprovante-cartao';
import {lerCodigoComprovante} from '../lib/comprovante';
import {formatDateTime} from '../lib/date-utils';
import {Comprovantes} from '../services/comprovante.service';
import {ProtemStore} from '../store/protem.store';

/**
 * Validar comprovante: o responsável digita o código de autenticação (ou lê o QR no Leitor)
 * e vê os dados gravados no sistema, para comparar com o papel. Se conferem, ele registra a
 * validação, que vai para a auditoria. Validar não muda o empréstimo.
 */
@Component({
  selector: 'app-r19-validar-comprovante',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, ComprovanteCartao],
  templateUrl: './R19ValidarComprovante.html',
})
export class R19ValidarComprovante {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly store = inject(ProtemStore);
  private readonly comprovantes = inject(Comprovantes);

  readonly digitado = signal(this.route.snapshot.queryParamMap.get('codigo') ?? '');
  /** O que foi conferido por último (o campo pode mudar sem refazer a consulta). */
  readonly conferido = signal(this.digitado());
  /** A validação desta consulta já foi registrada: o botão some até conferir outro código. */
  readonly registrado = signal(false);

  readonly consulta = computed(() => (this.conferido().trim() ? this.store.consultarComprovante(this.conferido()) : null));

  readonly documento = computed(() => {
    const c = this.consulta()?.comprovante;
    return c ? this.comprovantes.documento(c.tipo, c.emprestimoId) : undefined;
  });

  readonly validacoes = computed(() =>
    (this.consulta()?.validacoes ?? []).map((e) => ({
      id: e.id,
      quem: this.store.usuarios().find((u) => u.id === e.autorId)?.nome ?? 'Responsável',
      quando: formatDateTime(e.em),
    })),
  );

  conferir(event: Event) {
    event.preventDefault();
    const texto = this.digitado().trim();
    // Já no formato XXXX-XXXX-XXXX, no campo e no endereço
    const codigo = lerCodigoComprovante(texto);
    if (codigo) this.digitado.set(codigo);
    this.conferido.set(codigo ?? texto);
    this.registrado.set(false);
    // O código fica no endereço: dá para recarregar ou voltar sem perder a consulta
    this.router.navigate([], {queryParams: {codigo: codigo ?? (texto || null)}, replaceUrl: true});
  }

  registrar() {
    const res = this.store.registrarValidacaoComprovante(this.conferido());
    if (res.sucesso) this.registrado.set(true);
  }

  limpar() {
    this.digitado.set('');
    this.conferido.set('');
    this.registrado.set(false);
    this.router.navigate([], {queryParams: {codigo: null}, replaceUrl: true});
  }
}
