import type { Meta, StoryObj } from '@storybook/react-vite'
import { Center } from './Center'

const meta = {
  title: 'Layout/Center',
  component: Center,
  tags: ['autodocs'],
  args: {
    children: (
      <div
        style={{
          width: 48,
          height: 48,
          background: 'var(--uikit-color-primary-500, dodgerblue)',
          borderRadius: 6,
        }}
      />
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ height: 160, outline: '1px dashed var(--uikit-color-border)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Center>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: (args) => (
    <div style={{ height: '100%' }}>
      <Center {...args} style={{ height: '100%' }} />
    </div>
  ),
}

export const Inline: Story = {
  args: { inline: true },
}
