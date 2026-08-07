import type { Meta, StoryObj } from '@storybook/react-vite'
import { Text } from './Text'

const meta = {
  title: 'Primitives/Text',
  component: Text,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
    weight: { control: 'inline-radio', options: ['normal', 'medium', 'semibold', 'bold'] },
    tone: { control: 'inline-radio', options: ['default', 'muted'] },
    align: { control: 'inline-radio', options: ['left', 'center', 'right'] },
  },
  args: { children: '이 문구는 UI 킷의 기본 텍스트 컴포넌트입니다.' },
} satisfies Meta<typeof Text>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
        <Text key={size} {...args} size={size}>
          {size} — {args.children}
        </Text>
      ))}
    </div>
  ),
}

export const Weights: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {(['normal', 'medium', 'semibold', 'bold'] as const).map((weight) => (
        <Text key={weight} {...args} weight={weight}>
          {weight}
        </Text>
      ))}
    </div>
  ),
}

export const Tones: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Text {...args} tone="default">
        default
      </Text>
      <Text {...args} tone="muted">
        muted
      </Text>
    </div>
  ),
}

export const Mono: Story = {
  args: { mono: true, children: '1,234,567.89' },
}

/** truncate={1}과 truncate={2}가 같은 -webkit-line-clamp 경로를 타는지 시각적으로 비교한다 */
export const Truncate: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 240 }}>
      <Text truncate={1}>
        한 줄로 잘려야 하는 아주 길고 긴 문장입니다. 계속 이어지는 텍스트가 잘리는지 확인합니다.
      </Text>
      <Text truncate={2}>
        두 줄로 잘려야 하는 아주 길고 긴 문장입니다. 계속 이어지는 텍스트가 두 번째 줄 끝에서
        잘리는지 확인합니다. 세 번째 줄까지 넘어가면 안 됩니다.
      </Text>
    </div>
  ),
}

export const AsChild: Story = {
  render: (args) => (
    <Text {...args} asChild>
      <span>span으로 렌더링된 Text</span>
    </Text>
  ),
}
