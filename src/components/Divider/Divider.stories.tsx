import type { Meta, StoryObj } from '@storybook/react-vite'
import { Divider } from './Divider'

const meta = {
  title: 'Primitives/Divider',
  component: Divider,
  tags: ['autodocs'],
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    variant: { control: 'inline-radio', options: ['solid', 'dashed'] },
  },
} satisfies Meta<typeof Divider>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  parameters: { fixedWidth: 480 },
}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16, width: 480 }}>
      <Divider {...args} variant="solid" />
      <Divider {...args} variant="dashed" />
    </div>
  ),
}

export const Vertical: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, height: 48, alignItems: 'stretch' }}>
      <span>왼쪽</span>
      <Divider {...args} orientation="vertical" />
      <span>오른쪽</span>
    </div>
  ),
}

export const WithLabel: Story = {
  args: { label: 'OR' },
  parameters: { fixedWidth: 480 },
}
