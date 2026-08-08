import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar } from './Avatar'

const meta = {
  title: 'Primitives/Display/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg', 'xl'] },
  },
  args: { name: 'Jane Doe' },
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const WithImage: Story = {
  args: { src: 'https://i.pravatar.cc/128?img=12' },
}

/** src가 없으면 곧바로 이니셜 폴백으로 떨어진다. */
export const InitialsFallback: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <Avatar name="Jane Doe" />
      <Avatar name="Cher" />
      <Avatar name="김민수" />
    </div>
  ),
}

/** 로드에 실패하는 주소를 일부러 넣어 이니셜 폴백으로 되돌아가는지 확인한다. */
export const BrokenImage: Story = {
  args: { src: 'https://example.invalid/broken.png' },
}

export const NoNameNoFallback: Story = {
  args: { name: undefined },
}

export const CustomFallback: Story = {
  args: {
    name: undefined,
    fallback: <span aria-hidden="true">?</span>,
  },
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
        <Avatar key={size} {...args} size={size} />
      ))}
    </div>
  ),
}

export const Round: Story = {
  args: { isRound: true },
}
