import {HttpClient} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';
import {Observable} from 'rxjs';
import {EnvioCodigo} from '../lib/email-codigos';

/** Pede ao backend (modo api) que mande o código por e-mail (/api/email/codigo). */
@Injectable({providedIn: 'root'})
export class EmailApi {
  private readonly http = inject(HttpClient);

  enviarCodigo(envio: EnvioCodigo): Observable<void> {
    return this.http.post<void>('/api/email/codigo', envio);
  }
}
