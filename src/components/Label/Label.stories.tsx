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
 * data-disabled는 Label의 실제 disabled API다(LabelProps에 선언돼 있다). render로
 * 직접 엘리먼트를 만드는 건 이 값이 boolean 존재 여부로 동작하는 속성이라 컨트롤에서
 * 토글하기보다 켜진 모습을 그대로 보여주는 편이 낫기 때문이다.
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
