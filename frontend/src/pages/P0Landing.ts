import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {BrandLogo} from '../components/brand-logo/brand-logo';

interface PassoDoFluxo {
  icone: string;
  titulo: string;
  texto: string;
}

/** Página de entrada pública: o que é o Protem, como funciona e o acesso à plataforma. */
@Component({
  selector: 'app-p0-landing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, BrandLogo],
  templateUrl: './P0Landing.html',
})
export class P0Landing {
  readonly ano = new Date().getFullYear();

  /** O caminho de um pedido (Pedido, Aprovação, Retirada, Devolução). */
  readonly fluxo: PassoDoFluxo[] = [
    {icone: 'search', titulo: 'Pedido', texto: 'Escolha um item no catálogo e diga até quando precisa dele.'},
    {icone: 'task_alt', titulo: 'Aprovação', texto: 'O responsável pelo acervo analisa o pedido. Aprovado, o item fica reservado para você.'},
    {icone: 'qr_code_scanner', titulo: 'Retirada', texto: 'Retire no mesmo dia, mostrando o seu código. O prazo começa a contar aí.'},
    {icone: 'assignment_return', titulo: 'Devolução', texto: 'Devolva no prazo. Atraso pode bloquear a conta; item com avaria vai para manutenção.'},
  ];
}
