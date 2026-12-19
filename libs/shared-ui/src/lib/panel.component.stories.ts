import type { Meta, StoryObj } from '@storybook/angular';
import { expect, within } from '@storybook/test';
import { PanelComponent } from './panel.component';

const meta: Meta<PanelComponent> = {
  title: 'Shared UI/Panel',
  component: PanelComponent,
  args: { title: 'Orders' },
  render: (args) => ({ props: args, template: `<atb-panel [title]="title" style="width: 320px"><p>Panel content</p></atb-panel>` }),
};
export default meta;
type Story = StoryObj<PanelComponent>;

export const WithContent: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { name: 'Orders' })).toBeInTheDocument();
    await expect(c.getByText('Panel content')).toBeInTheDocument();
  },
};
