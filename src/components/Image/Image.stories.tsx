import type { Meta, StoryObj } from '@storybook/react-vite'
import { Image } from './Image'

const meta = {
  title: 'Primitives/Utility/Image',
  component: Image,
  tags: ['autodocs'],
  argTypes: {
    fit: {
      control: 'inline-radio',
      options: ['cover', 'contain', 'fill', 'none', 'scale-down'],
    },
  },
  args: {
    src: 'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=400',
    alt: '산 풍경 사진',
  },
} satisfies Meta<typeof Image>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: (args) => (
    <div style={{ width: 240, height: 160 }}>
      <Image {...args} />
    </div>
  ),
}

export const FitModes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {(['cover', 'contain', 'fill', 'none', 'scale-down'] as const).map((fit) => (
        <div key={fit} style={{ width: 160, height: 120 }}>
          <Image {...args} fit={fit} />
        </div>
      ))}
    </div>
  ),
}

export const BrokenWithFallback: Story = {
  args: {
    src: '/definitely-broken.jpg',
    fallback: <span>이미지를 불러올 수 없습니다</span>,
  },
  render: (args) => (
    <div style={{ width: 240, height: 160 }}>
      <Image {...args} />
    </div>
  ),
}
