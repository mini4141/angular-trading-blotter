import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { generateRows } from '@atb/models';
import { BlotterStore, InstrumentsApi } from '@atb/data-access-ticks';
import { BlotterGridComponent } from './blotter-grid.component';

describe('BlotterGridComponent (TestBed)', () => {
  it('loads the universe into the grid and the store', async () => {
    const rows = generateRows(4); // 4 instruments x 25 venues
    TestBed.configureTestingModule({
      imports: [BlotterGridComponent],
      providers: [provideExperimentalZonelessChangeDetection(), { provide: InstrumentsApi, useValue: { rows$: of(rows) } }],
    });
    const fixture = TestBed.createComponent(BlotterGridComponent);
    await fixture.whenStable();

    const store = TestBed.inject(BlotterStore);
    expect(store.rowCount()).toBe(100);
    expect(store.issuers().length).toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('ag-grid-angular')).not.toBeNull();
    // AG Grid initialises asynchronously; wait for its API before asking for the displayed rows.
    for (let i = 0; i < 40 && fixture.componentInstance.displayedCount() === 0; i++) await new Promise((r) => setTimeout(r, 50));
    expect(fixture.componentInstance.displayedCount()).toBe(100);
  });
});
