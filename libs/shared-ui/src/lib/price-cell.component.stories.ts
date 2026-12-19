import type { Meta, StoryObj } from '@storybook/angular';
import { expect, waitFor, within } from '@storybook/test';
import { PriceCellComponent } from './price-cell.component';

const meta: Meta<PriceCellComponent> = {
  title: 'Shared UI/Price cell',
  component: PriceCellComponent,
  args: { value: 101.125 },
};
export default meta;
type Story = StoryObj<PriceCellComponent>;

export const Static: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/101\.125/)).toBeInTheDocument();
  },
};

/** Ticks up once after render: the cell shows the new price and the up marker. */
export const Ticking: Story = {
  render: (args) => ({ props: { ...args, ready: (c: PriceCellComponent) => setTimeout(() => c.update(101.25), 50) }, template: `<atb-price-cell #c [value]="value" />{{ ready(c) ? '' : '' }}` }),
  play: async ({ canvasElement }) => {
    const cell = canvasElement.querySelector('.price') as HTMLElement;
    await waitFor(() => expect(cell.dataset['direction']).toBe('up'));
    await expect(cell.textContent).toContain('101.250');
  },
};
