import type { Meta, StoryObj } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from '@storybook/test';
import { Toast, ToastsComponent } from './toast.component';

interface Args {
  toasts: Toast[];
  dismissed: string;
}

const meta: Meta<Args> = {
  title: 'Shared UI/Toasts',
  component: ToastsComponent,
  args: {
    dismissed: '',
    toasts: [
      { id: '1', kind: 'success', text: 'BUY 1,000,000 XS1000000010 @ 101.25: FILLED' },
      { id: '2', kind: 'info', text: 'BUY 1,000,000 XS1000000010 @ 101.25: NEW' },
    ],
  },
  render: (args) => ({
    props: args,
    template: `<atb-toasts [toasts]="toasts" (dismiss)="dismissed = $event" style="display:block;width:380px" /><span data-testid="dismissed">{{ dismissed }}</span>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Stack: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('status')).toHaveLength(2);
    await userEvent.click(c.getAllByRole('button', { name: 'dismiss' })[0]);
    await waitFor(() => expect(c.getByTestId('dismissed')).toHaveTextContent('1'));
  },
};
export const Rejected: Story = { args: { toasts: [{ id: 'e', kind: 'error', text: 'Order rejected by the gateway' }] } };
