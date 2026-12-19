import type { Preview } from '@storybook/angular';

const preview: Preview = {
  parameters: {
    backgrounds: { default: 'blotter', values: [{ name: 'blotter', value: '#0d1117' }] },
    layout: 'padded',
  },
  decorators: [],

};

export default preview;
