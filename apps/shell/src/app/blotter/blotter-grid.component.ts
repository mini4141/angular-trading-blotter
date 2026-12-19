import { ChangeDetectionStrategy, Component, effect, inject, output, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  colorSchemeDarkBlue,
  ColDef,
  GetRowIdParams,
  GridApi,
  GridReadyEvent,
  IRowNode,
  ModuleRegistry,
  themeQuartz,
} from 'ag-grid-community';
import { map } from 'rxjs';
import { rowId } from '@atb/models';
import { BlotterStore, InstrumentsApi } from '@atb/data-access-ticks';
import { DepthBarComponent, PriceCellComponent } from '@atb/shared-ui';
import { BlotterRow, toRow } from './blotter-row';

ModuleRegistry.registerModules([AllCommunityModule]);

const priceCol = (field: 'bid' | 'ask' | 'last'): ColDef<BlotterRow> => ({
  field,
  headerName: field.toUpperCase(),
  width: 110,
  type: 'rightAligned',
  cellRenderer: PriceCellComponent,
  enableCellChangeFlash: true,
});

@Component({
  selector: 'atb-blotter-grid',
  imports: [AgGridAngular],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ag-grid-angular
    class="grid"
    data-testid="blotter-grid"
    [theme]="theme"
    [columnDefs]="columns"
    [rowData]="rows()"
    [getRowId]="getRowId"
    [rowHeight]="28"
    [headerHeight]="32"
    [animateRows]="false"
    [suppressCellFocus]="true"
    [isExternalFilterPresent]="isFilterPresent"
    [doesExternalFilterPass]="passesFilter"
    (gridReady)="onReady($event)"
    (viewportChanged)="onViewportChanged()"
    (rowClicked)="rowSelected.emit($event.data!)"
  />`,
  styles: `:host { display: block; height: 100%; } .grid { height: 100%; width: 100%; }`,
})
export class BlotterGridComponent {
  private readonly store = inject(BlotterStore);
  private api?: GridApi<BlotterRow>;
  /** Latest values for all 50,000 rows. */
  private readonly current = new Map<string, BlotterRow>();
  /** Rows AG Grid has rendered (viewport plus row buffer); only these get transactions as ticks arrive. */
  private visible = new Set<string>();
  /** Off-screen rows that changed since AG Grid last saw them; flushed when they scroll into view. */
  private readonly stale = new Set<string>();

  readonly rowSelected = output<BlotterRow>();
  protected readonly theme = themeQuartz.withPart(colorSchemeDarkBlue).withParams({ fontSize: 12, spacing: 5 });
  protected readonly columns: ColDef<BlotterRow>[] = [
    { field: 'isin', headerName: 'ISIN', width: 140, pinned: 'left' },
    { field: 'issuer', width: 200, filter: true },
    { field: 'type', width: 80 },
    { field: 'venue', width: 90 },
    priceCol('bid'),
    priceCol('ask'),
    priceCol('last'),
    { headerName: 'DEPTH', colId: 'depth', width: 140, cellRenderer: DepthBarComponent, valueGetter: (p) => (p.data ? p.data.bidSize - p.data.askSize : 0) },
    { field: 'ts', headerName: 'UPDATED', width: 110, valueFormatter: (p) => (p.value ? new Date(p.value).toISOString().slice(11, 23) : '') },
  ];

  protected readonly rows = toSignal(
    inject(InstrumentsApi).rows$.pipe(
      map((instruments) => {
        const rows = instruments.map(toRow);
        this.current.clear();
        for (const r of rows) this.current.set(r._id, r);
        this.store.setUniverse(rows.length, [...new Set(rows.map((r) => r.issuer))].sort());
        return rows;
      }),
    ),
    { initialValue: [] as BlotterRow[] },
  );

  protected readonly getRowId = (p: GetRowIdParams<BlotterRow>) => p.data._id;
  protected readonly isFilterPresent = () => this.store.issuerFilter().trim() !== '';
  protected readonly passesFilter = (node: IRowNode<BlotterRow>) =>
    !!node.data && node.data.issuer.toLowerCase().includes(this.store.issuerFilter().trim().toLowerCase());

  constructor() {
    // Viewport-aware delta updates: every tick lands in `current`, but only rendered rows go to AG Grid
    // (~30-50 rows per 100 ms batch instead of ~1,000). rowNode.updateData refreshes that row's cells (and flashes
    // the changed ones) without re-running the 50,000-row model: prices drive neither the sort nor the filter.
    // Hidden rows catch up when they scroll into view (onViewportChanged).
    effect(() => {
      const { ticks } = this.store.batch();
      untracked(() => {
        if (!this.api || ticks.length === 0 || this.current.size === 0) return;
        // Re-read the rendered rows each batch (~40 nodes): a filter change re-renders rows without a viewport event.
        this.onViewportChanged();
        for (const t of ticks) {
          const id = rowId(t);
          const prev = this.current.get(id);
          if (!prev) continue;
          const next: BlotterRow = { ...prev, bid: t.bid, ask: t.ask, last: t.last, bidSize: t.bidSize, askSize: t.askSize, ts: t.ts };
          this.current.set(id, next);
          if (this.visible.has(id)) this.api.getRowNode(id)?.updateData(next);
          else this.stale.add(id);
        }
      });
    });
    effect(() => {
      this.store.issuerFilter();
      untracked(() => this.api?.onFilterChanged());
    });
  }

  onReady(e: GridReadyEvent<BlotterRow>) {
    this.api = e.api;
  }

  /** Refreshes the rendered-row set and pushes the latest values of rows that changed while off screen. */
  onViewportChanged() {
    if (!this.api) return;
    this.visible = new Set(this.api.getRenderedNodes().map((n) => n.id ?? ''));
    for (const id of this.visible) {
      if (!this.stale.delete(id)) continue;
      const row = this.current.get(id);
      if (row) this.api.getRowNode(id)?.updateData(row);
    }
  }

  /** For tests and the perf script: rows after the issuer filter. */
  displayedCount(): number {
    return this.api?.getDisplayedRowCount() ?? 0;
  }

}
