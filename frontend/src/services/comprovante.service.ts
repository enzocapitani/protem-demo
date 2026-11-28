import {Injectable, inject, signal} from '@angular/core';
import {DocumentoComprovante, TipoComprovante, montarComprovante, podeEmitir} from '../lib/comprovante';
import {baixarComprovante} from '../lib/pdf';
import {ProtemStore} from '../store/protem.store';
import {Emprestimo} from '../types/models';

/** Monta, baixa e imprime o comprovante de retirada ou de devolução, no próprio navegador. */
@Injectable({providedIn: 'root'})
export class Comprovantes {
  private readonly store = inject(ProtemStore);

  readonly gerando = signal(false);
  readonly erro = signal<string | null>(null);

  /**
   * O empréstimo, se quem está logado pode ver o comprovante dele: o responsável vê o de
   * qualquer pessoa; aluno e professor, só os próprios (mesmo digitando o endereço de outro).
   */
  emprestimoVisivel(emprestimoId: string): Emprestimo | undefined {
    const usuario = this.store.usuarioLogado();
    const emp = this.store.emprestimos().find((e) => e.id === emprestimoId);
    if (!usuario || !emp) return undefined;
    return usuario.perfil === 'responsavel' || emp.usuarioId === usuario.id ? emp : undefined;
  }

  /** O comprovante pronto para a tela, ou undefined se não existe ou a pessoa não pode ver. */
  documento(tipo: TipoComprovante, emprestimoId: string): DocumentoComprovante | undefined {
    const emprestimo = this.emprestimoVisivel(emprestimoId);
    if (!emprestimo || !podeEmitir(tipo, emprestimo)) return undefined;
    return montarComprovante(tipo, {
      emprestimo,
      itens: this.store.itens(),
      categorias: this.store.categorias(),
      usuarios: this.store.usuarios(),
      ocorrencias: this.store.ocorrencias(),
      auditoria: this.store.auditoria(),
      agora: this.store.agora(),
      origem: typeof location !== 'undefined' ? location.origin : undefined,
    });
  }

  async baixar(documento: DocumentoComprovante): Promise<void> {
    if (this.gerando()) return;
    this.gerando.set(true);
    this.erro.set(null);
    try {
      await baixarComprovante(documento);
    } catch {
      this.erro.set('Não deu para gerar o PDF. Tente de novo.');
    } finally {
      this.gerando.set(false);
    }
  }

  /** Impressão do navegador: o CSS de impressão (styles.css) deixa só o comprovante na folha. */
  imprimir(): void {
    window.print();
  }
}
