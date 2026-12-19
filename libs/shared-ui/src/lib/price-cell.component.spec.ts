import { TestBed } from '@angular/core/testing';
import { PriceCellComponent } from './price-cell.component';

describe('PriceCellComponent', () => {
  it('shows the price and marks the direction of a change', () => {
    const fixture = TestBed.createComponent(PriceCellComponent);
    fixture.componentRef.setInput('value', 100.5);
    fixture.detectChanges();
    fixture.componentInstance.update(100.75);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement.querySelector('.price');
    expect(el.textContent).toContain('100.750');
    expect(el.dataset['direction']).toBe('up');
  });
});
