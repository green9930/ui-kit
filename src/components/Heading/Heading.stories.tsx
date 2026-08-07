import type { Meta, StoryObj } from '@storybook/react-vite'
import { Heading } from './Heading'

const meta = {
  title: 'Primitives/Heading',
  component: Heading,
  tags: ['autodocs'],
  argTypes: {
    level: { control: 'inline-radio', options: [1, 2, 3, 4, 5, 6] },
    size: {
      control: 'inline-radio',
      options: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
    },
    weight: { control: 'inline-radio', options: ['normal', 'medium', 'semibold', 'bold'] },
  },
  args: { level: 2, children: '섹션 제목' },
} satisfies Meta<typeof Heading>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** level은 그대로 두고 size만 파생값을 확인한다 */
export const Levels: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {([1, 2, 3, 4, 5, 6] as const).map((level) => (
        <Heading key={level} level={level}>
          h{level} 제목
        </Heading>
      ))}
    </div>
  ),
}

/** h2인데 시각적으로는 h5처럼 작게 보이는, level과 size가 분리된 대표 사례 */
export const LevelSizeMismatch: Story = {
  args: { level: 2, size: 'sm', children: '문서 구조는 h2, 시각은 작게' },
}

export const Weights: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {(['normal', 'medium', 'semibold', 'bold'] as const).map((weight) => (
        <Heading key={weight} {...args} weight={weight}>
          {weight}
        </Heading>
      ))}
    </div>
  ),
}

export const Truncate: Story = {
  args: {
    level: 1,
    truncate: 1,
    children: '한 줄로 잘려야 하는 아주 길고 긴 제목입니다. 계속 이어지는 텍스트입니다.',
  },
  render: (args) => (
    <div style={{ maxWidth: 280 }}>
      <Heading {...args} />
    </div>
  ),
}

export const AsChild: Story = {
  render: (args) => (
    <Heading {...args} asChild>
      <div>div로 렌더링된 Heading</div>
    </Heading>
  ),
}
