import type { Meta, StoryObj } from '@storybook/angular';
import { expect, fn, userEvent, within } from '@storybook/test';
import { ButtonComponent, ButtonVariant } from './button.component';

interface Args {
  variant: ButtonVariant;
  disabled: boolean;
  label: string;
}

const meta: Meta<Args> = {
  title: 'Shared UI/Button',
  component: ButtonComponent,
  args: { variant: 'primary', disabled: false, label: 'New order' },
  render: (args) => ({ props: args, template: `<atb-button [variant]="variant" [disabled]="disabled">{{ label }}</atb-button>` }),
};
export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'New order' });
    const clicked = fn();
    button.addEventListener('click', clicked);
    await userEvent.click(button);
    await expect(clicked).toHaveBeenCalledTimes(1);
  },
};
export const Buy: Story = { args: { variant: 'buy', label: 'Buy' } };
export const Sell: Story = { args: { variant: 'sell', label: 'Sell' } };
export const Disabled: Story = {
  args: { disabled: true, label: 'Sending' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Sending' })).toBeDisabled();
  },
};
