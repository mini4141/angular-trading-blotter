import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Instrument } from '@atb/models';
import { APP_CONFIG } from './config';

@Injectable({ providedIn: 'root' })
export class InstrumentsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_CONFIG).gatewayUrl;

  /** 50,000 rows, fetched once and shared by every consumer. */
  readonly rows$: Observable<Instrument[]> = this.http.get<Instrument[]>(`${this.base}/instruments`).pipe(shareReplay(1));
}
