import type { Meta, StoryObj } from '@storybook/react-vite'
import { Skeleton } from './Skeleton'

const meta = {
  title: 'Primitives/Status/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['text', 'circle', 'rect'] },
  },
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

// 기본 variant='text'는 width:100%라 고정 폭이 없으면 뷰포트 끝까지 늘어난다 —
// 같은 이유로 480을 받는 Divider의 Playground와 동일한 처리다(리뷰 라운드 1).
export const Playground: Story = {
  parameters: { fixedWidth: 480 },
}

export const Variants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Skeleton variant="text" width={160} />
      <Skeleton variant="circle" />
      <Skeleton variant="rect" width={160} />
    </div>
  ),
}

export const TextLines: Story = {
  args: { variant: 'text', lines: 3 },
  parameters: { fixedWidth: 480 },
}

export const CardPlaceholder: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, width: 320 }}>
      <Skeleton variant="circle" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Skeleton variant="text" width="60%" />
        <Skeleton variant="text" lines={2} />
      </div>
    </div>
  ),
}
