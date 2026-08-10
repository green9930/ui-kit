import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from './Input'

const meta = {
  title: 'Primitives/Form/Input',
  component: Input,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['outline', 'filled'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: { placeholder: '이메일을 입력하세요' },
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Input {...args} variant="outline" />
      <Input {...args} variant="filled" />
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Input {...args} size="sm" />
      <Input {...args} size="md" />
      <Input {...args} size="lg" />
    </div>
  ),
}

/** default / focus / invalid / disabled / readonly / placeholder를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Input {...args} />
      <Input {...args} autoFocus />
      <Input {...args} isInvalid defaultValue="유효하지 않은 값" />
      <Input {...args} isDisabled defaultValue="비활성" />
      <Input {...args} isReadOnly defaultValue="읽기 전용" />
    </div>
  ),
}

export const WithSlots: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Input {...args} startSlot={<span aria-hidden="true">$</span>} placeholder="0.00" />
      <Input {...args} endSlot={<span aria-hidden="true">kg</span>} placeholder="무게" />
    </div>
  ),
}

/** 폭이 가변인 케이스는 480px 컨테이너 안에서 검토한다 */
export const FullWidth: Story = {
  args: { fullWidth: true },
  parameters: { fixedWidth: 480 },
}
