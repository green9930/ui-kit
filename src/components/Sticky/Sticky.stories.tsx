import type { Meta, StoryObj } from '@storybook/react-vite'
import { Sticky } from './Sticky'

const meta = {
  title: 'Layout/Sticky',
  component: Sticky,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sticky>

export default meta
type Story = StoryObj<typeof meta>

/**
 * 스크롤해서 헤더가 위에 붙는지 확인한다. 조상에 `overflow: hidden`이 있거나 부모가
 * 이 엘리먼트보다 크지 않으면 이 효과 자체가 조용히 사라진다(Sticky.tsx 하드파트
 * 주석 참고) — 이 스토리의 스크롤 컨테이너는 그 두 조건을 피해 뒀다.
 */
export const StickyHeader: Story = {
  render: () => (
    <div style={{ height: 400, overflowY: 'auto', border: '1px solid var(--uikit-color-border)' }}>
      <Sticky
        position="top"
        offset={0}
        style={{
          background: 'var(--uikit-color-surface)',
          padding: 12,
          borderBottom: '1px solid var(--uikit-color-border)',
        }}
      >
        스크롤해도 위에 붙는 헤더
      </Sticky>
      {Array.from({ length: 40 }, (_, i) => (
        <p key={i} style={{ padding: '0 12px' }}>
          줄 {i + 1}
        </p>
      ))}
    </div>
  ),
}
