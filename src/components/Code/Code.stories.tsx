import type { Meta, StoryObj } from '@storybook/react-vite'
import { Code } from './Code'

const meta = {
  title: 'Primitives/Display/Code',
  component: Code,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['inline', 'block'] },
  },
  args: { children: 'const answer = 42' },
} satisfies Meta<typeof Code>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Inline: Story = {
  render: () => (
    <p>
      문장 속에 <Code>npm install</Code>처럼 짧은 코드 조각을 끼워 넣는다.
    </p>
  ),
}

export const Block: Story = {
  args: {
    variant: 'block',
    children: `function greet(name) {
  return \`Hello, \${name}!\`
}`,
  },
}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Code {...args} variant="inline" />
      <Code {...args} variant="block" />
    </div>
  ),
}
