import { inject, Injectable, signal } from '@angular/core';
import { BehaviorSubject, defer, EMPTY, Observable, retry, share, switchMap, timer } from 'rxjs';
import { webSocket } from 'rxjs/webSocket';
import { TickFrame } from '@atb/models';
import { APP_CONFIG, wsUrl } from './config';

export type StreamStatus = 'connecting' | 'open' | 'reconnecting';

/** Opens a WebSocket with exponential backoff (0.5 s .. 10 s) and reports its status as a signal. */
export function reconnectingSocket<T>(url: string, status: (s: StreamStatus) => void): Observable<T> {
  return defer(() => {
    status('connecting');
    return webSocket<T>({ url, openObserver: { next: () => status('open') } });
  }).pipe(
    retry({
      resetOnSuccess: true,
      delay: (_err, attempt) => {
        status('reconnecting');
        return timer(Math.min(500 * 2 ** (attempt - 1), 10_000));
      },
    }),
  );
}

@Injectable({ providedIn: 'root' })
export class TickStream {
  private readonly url = wsUrl(inject(APP_CONFIG).gatewayUrl, '/ws/ticks');
  private readonly enabled = new BehaviorSubject(true);
  readonly status = signal<StreamStatus>('connecting');

  /** Pausing closes the socket (switchMap to EMPTY unsubscribes); resuming opens a fresh one. */
  readonly frames$: Observable<TickFrame> = this.enabled.pipe(
    switchMap((on) => (on ? reconnectingSocket<TickFrame>(this.url, (s) => this.status.set(s)) : EMPTY)),
    share(),
  );

  setEnabled(on: boolean) {
    this.enabled.next(on);
  }
}
