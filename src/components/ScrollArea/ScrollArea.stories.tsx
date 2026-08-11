import type { Meta, StoryObj } from '@storybook/react-vite'
import { ScrollArea } from './ScrollArea'

const longContent = Array.from({ length: 20 }, (_, i) => <p key={i}>줄 {i + 1}</p>)

const meta = {
  title: 'Layout/ScrollArea',
  component: ScrollArea,
  tags: ['autodocs'],
  args: { maxHeight: '12rem', children: longContent },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ScrollArea>

export default meta
type Story = StoryObj<typeof meta>

export const Vertical: Story = {}

export const Horizontal: Story = {
  args: {
    axis: 'horizontal',
    maxHeight: undefined,
    children: (
      <div style={{ display: 'flex', gap: 8, width: 'max-content' }}>
        {Array.from({ length: 20 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 64,
              height: 64,
              flexShrink: 0,
              background: 'var(--uikit-color-surface-subtle)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {i + 1}
          </div>
        ))}
      </div>
    ),
  },
}

/** hideScrollbar는 시각적 표시만 지운다 — Tab으로 이 영역에 들어와 화살표 키로 스크롤해보면
 *  스크롤바가 안 보여도 동작이 그대로임을 확인할 수 있다(ScrollArea.tsx 하드파트 참고) */
export const HiddenScrollbar: Story = {
  args: { hideScrollbar: true },
}
