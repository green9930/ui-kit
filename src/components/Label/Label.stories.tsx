import type { Meta, StoryObj } from '@storybook/react-vite'
import { Label } from './Label'

const meta = {
  title: 'Primitives/Form/Label',
  component: Label,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: { children: '이메일' },
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Label {...args} size="sm" />
      <Label {...args} size="md" />
      <Label {...args} size="lg" />
    </div>
  ),
}

export const Required: Story = {
  args: { isRequired: true },
}

/*
 * data-disabled는 타입에 없는 값이라(Label에 isDisabled prop이 없다) args 오브젝트로
 * 넘기면 tsc가 "알 수 없는 속성"으로 막는다. JSX 위에서는 data-*가 항상 허용되는
 * TypeScript 특례를 그대로 쓰기 위해 render로 직접 엘리먼트를 만든다.
 */
export const FollowingDisabledControl: Story = {
  render: (args) => <Label {...args} data-disabled />,
}

export const WithHtmlFor: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Label {...args} htmlFor="email-input" />
      <input id="email-input" placeholder="you@example.com" />
    </div>
  ),
}
