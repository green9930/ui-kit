import type { Meta, StoryObj } from '@storybook/react-vite'
import { Spacer } from './Spacer'

const box = (label: string) => (
  <div
    key={label}
    style={{
      display: 'grid',
      placeItems: 'center',
      width: 48,
      height: 48,
      background: 'var(--uikit-color-surface-subtle)',
      border: '1px solid var(--uikit-color-border)',
      borderRadius: 6,
    }}
  >
    {label}
  </div>
)

const meta = {
  title: 'Layout/Spacer',
  component: Spacer,
  tags: ['autodocs'],
} satisfies Meta<typeof Spacer>

export default meta
type Story = StoryObj<typeof meta>

/** size 없이 flex 컨테이너 안에 두면 남은 공간을 전부 차지해 양끝 정렬을 만든다 */
export const FillsRemainingSpace: Story = {
  render: () => (
    <div style={{ display: 'flex', width: 320, outline: '1px dashed var(--uikit-color-border)' }}>
      {box('왼쪽')}
      <Spacer />
      {box('오른쪽')}
    </div>
  ),
}

export const FixedGap: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', outline: '1px dashed var(--uikit-color-border)' }}>
      {box('위')}
      <Spacer size={8} axis="vertical" />
      {box('아래')}
    </div>
  ),
}

/**
 * flex 컨테이너 밖에 두면 아무 자리도 차지하지 않는다 — 의도된 동작이다(Spacer.tsx
 * 하드파트 주석 참고). 아래 두 박스 사이에 Spacer가 있어도 붙어 있는 게 정상이다.
 */
export const OutsideFlexIsANoOp: Story = {
  render: () => (
    <div style={{ outline: '1px dashed var(--uikit-color-border)' }}>
      {box('위')}
      <Spacer size={8} />
      {box('아래')}
    </div>
  ),
}
