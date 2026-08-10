import type { Meta, StoryObj } from '@storybook/react-vite'
import { Textarea } from './Textarea'

const meta = {
  title: 'Primitives/Form/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['outline', 'filled'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    resize: { control: 'inline-radio', options: ['none', 'vertical', 'both'] },
  },
  args: { placeholder: '자세한 내용을 입력하세요' },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Textarea {...args} variant="outline" />
      <Textarea {...args} variant="filled" />
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Textarea {...args} size="sm" />
      <Textarea {...args} size="md" />
      <Textarea {...args} size="lg" />
    </div>
  ),
}

/** default / focus / invalid / disabled / readonly / placeholder를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <Textarea {...args} />
      <Textarea {...args} autoFocus />
      <Textarea {...args} isInvalid defaultValue="유효하지 않은 값" />
      <Textarea {...args} isDisabled defaultValue="비활성" />
      <Textarea {...args} isReadOnly defaultValue="읽기 전용" />
    </div>
  ),
}

export const RowsAndResize: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Textarea {...args} rows={2} resize="none" />
      <Textarea {...args} rows={4} resize="vertical" />
      <Textarea {...args} rows={4} resize="both" />
    </div>
  ),
}

/** rows를 최소 높이로 유지한 채 내용이 늘어나면 같이 자란다. resize 핸들은 강제로 사라진다 */
export const AutoResize: Story = {
  args: { autoResize: true, rows: 2, resize: 'both' },
}

export const WithSlots: Story = {
  render: (args) => (
    <Textarea {...args} startSlot={<span aria-hidden="true">✎</span>} />
  ),
}

/** 폭이 가변인 케이스는 480px 컨테이너 안에서 검토한다 */
export const FullWidth: Story = {
  args: { fullWidth: true },
  parameters: { fixedWidth: 480 },
}
