import type { Meta, StoryObj } from '@storybook/react-vite'
import { AspectRatio } from './AspectRatio'

const meta = {
  title: 'Primitives/Utility/AspectRatio',
  component: AspectRatio,
  tags: ['autodocs'],
} satisfies Meta<typeof AspectRatio>

export default meta
type Story = StoryObj<typeof meta>

const demoImage = (
  <img
    src="https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=400"
    alt="산 풍경 사진"
  />
)

export const Playground: Story = {
  render: (args) => (
    <div style={{ width: 320 }}>
      <AspectRatio {...args}>{demoImage}</AspectRatio>
    </div>
  ),
}

export const CommonRatios: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {[16 / 9, 4 / 3, 1, 3 / 4].map((ratio) => (
        <div key={ratio} style={{ width: 200 }}>
          <AspectRatio ratio={ratio}>{demoImage}</AspectRatio>
        </div>
      ))}
    </div>
  ),
}
