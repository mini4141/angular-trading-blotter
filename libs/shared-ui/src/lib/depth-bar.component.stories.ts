import type { Meta, StoryObj } from '@storybook/angular';
import { expect, within } from '@storybook/test';
import { DepthBarComponent } from './depth-bar.component';

const meta: Meta<DepthBarComponent> = {
  title: 'Shared UI/Depth bar',
  component: DepthBarComponent,
  args: { bidSize: 3_000_000, askSize: 1_000_000 },
  render: (args) => ({ props: args, template: `<div style="width: 160px; height: 24px"><atb-depth-bar [bidSize]="bidSize" [askSize]="askSize" /></div>` }),
};
export default meta;
type Story = StoryObj<DepthBarComponent>;

export const BidHeavy: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('meter')).toHaveAttribute('aria-valuenow', '75');
  },
};
export const Balanced: Story = { args: { bidSize: 2_000_000, askSize: 2_000_000 } };
