import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NewOrder } from '@atb/models';
import { OrdersApi, OrdersStore } from '@atb/data-access-orders';
import { ButtonComponent, PanelComponent, Toast, ToastsComponent } from '@atb/shared-ui';

/**
 * The order ticket: a separate Nx app exposed through Module Federation. It posts to the gateway and confirms
 * from the orders WebSocket (the shared OrdersStore), not from the HTTP response.
 */
@Component({
  selector: 'atb-order-ticket',
  imports: [ReactiveFormsModule, PanelComponent, ButtonComponent, ToastsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<atb-panel title="Order ticket">
    <atb-button panel-actions variant="ghost" (click)="close()">Close</atb-button>
    <form [formGroup]="form" (ngSubmit)="submit()" data-testid="order-ticket">
      <label>ISIN <input formControlName="isin" data-testid="ticket-isin" autocomplete="off" /></label>
      <div class="sides" role="radiogroup" aria-label="side">
        <label><input type="radio" formControlName="side" value="BUY" /> Buy</label>
        <label><input type="radio" formControlName="side" value="SELL" /> Sell</label>
      </div>
      <label>Quantity <input type="number" formControlName="qty" min="1" step="100000" data-testid="ticket-qty" /></label>
      <label>Price <input type="number" formControlName="price" step="0.001" data-testid="ticket-price" /></label>
      <atb-button type="submit" [variant]="form.controls.side.value === 'BUY' ? 'buy' : 'sell'" [disabled]="form.invalid || sending()">
        {{ form.controls.side.value === 'BUY' ? 'Buy' : 'Sell' }} {{ form.controls.isin.value }}
      </atb-button>
    </form>
    <atb-toasts [toasts]="toasts()" (dismiss)="dismiss($event)" />
  </atb-panel>`,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; align-items: end; margin-bottom: 8px; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #8d96a0; }
    input:not([type='radio']) { font: inherit; font-size: 13px; color: #e6edf3; background: #0d1117; border: 1px solid #3d444d; border-radius: 4px; padding: 5px 8px; }
    .sides { display: flex; gap: 12px; align-items: center; } .sides label { flex-direction: row; align-items: center; font-size: 12px; color: #e6edf3; }
    atb-button[type], form atb-button { grid-column: 1 / -1; }
  `,
})
export class RemoteEntryComponent {
  private readonly api = inject(OrdersApi);
  private readonly orders = inject(OrdersStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Bound from the query string (withComponentInputBinding) when a blotter row is clicked. */
  readonly isin = input<string>();
  readonly price = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    isin: ['', Validators.required],
    side: ['BUY' as NewOrder['side']],
    qty: [1_000_000, [Validators.required, Validators.min(1)]],
    price: [100, [Validators.required, Validators.min(0.001)]],
  });
  protected readonly sending = signal(false);
  private readonly submittedId = signal<string | null>(null);
  private readonly submitted = computed(() => {
    const id = this.submittedId();
    return id ? this.orders.orders().find((o) => o._id === id) : undefined;
  });
  protected readonly toasts = signal<Toast[]>([]);

  constructor() {
    effect(() => {
      const isin = this.isin();
      const price = Number(this.price());
      if (isin) this.form.patchValue({ isin, ...(price > 0 ? { price } : {}) });
    });
    // Confirmation comes over the WebSocket: NEW, then FILLED.
    effect(() => {
      const o = this.submitted();
      if (o) this.push({ id: `${o._id}-${o.status}`, kind: o.status === 'FILLED' ? 'success' : 'info', text: `${o.side} ${o.qty.toLocaleString()} ${o.isin} @ ${o.price}: ${o.status}` });
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.sending.set(true);
    this.api
      .create(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (o) => {
        this.sending.set(false);
        this.submittedId.set(o._id);
      },
      error: () => {
        this.sending.set(false);
        this.push({ id: String(Date.now()), kind: 'error', text: 'Order rejected by the gateway' });
      },
    });
  }

  dismiss(id: string) {
    this.toasts.update((ts) => ts.filter((t) => t.id !== id));
  }

  close() {
    this.router.navigate(['/']);
  }

  private push(t: Toast) {
    this.toasts.update((ts) => [t, ...ts.filter((x) => x.id !== t.id)].slice(0, 4));
  }
}
