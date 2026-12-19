import type { Meta, StoryObj } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from '@storybook/test';
import { FilterInputComponent } from './filter-input.component';

interface Args {
  label: string;
  placeholder: string;
  options: string[];
  text: string;
}

const meta: Meta<Args> = {
  title: 'Shared UI/Filter input',
  component: FilterInputComponent,
  args: { label: 'Issuer', placeholder: 'e.g. Dunmore Bank', options: ['Dunmore Bank', 'Eastgate Energy'], text: '' },
  // Two-way binding ([(value)]) echoed into the page, so the play function checks the model() output.
  render: (args) => ({
    props: args,
    template: `<atb-filter-input [label]="label" [placeholder]="placeholder" [options]="options" [(value)]="text" /><span data-testid="echo">{{ text }}</span>`,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Typing: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.type(c.getByLabelText('Issuer'), 'Dun');
    await waitFor(() => expect(c.getByTestId('echo')).toHaveTextContent('Dun'));
  },
};
