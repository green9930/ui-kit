import type { Meta, StoryObj } from '@storybook/react-vite'
import { Kbd } from './Kbd'

const meta = {
  title: 'Primitives/Display/Kbd',
  component: Kbd,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  args: { children: 'Ctrl' },
} satisfies Meta<typeof Kbd>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Shortcut: Story = {
  render: (args) => (
    <p>
      <Kbd {...args}>Ctrl</Kbd> + <Kbd {...args}>K</Kbd>로 커맨드 팔레트를 연다.
    </p>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {(['sm', 'md'] as const).map((size) => (
        <Kbd key={size} {...args} size={size} />
      ))}
    </div>
  ),
}
