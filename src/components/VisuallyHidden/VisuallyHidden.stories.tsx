import type { Meta, StoryObj } from '@storybook/react-vite'
import { VisuallyHidden } from './VisuallyHidden'

const meta = {
  title: 'Primitives/VisuallyHidden',
  component: VisuallyHidden,
  tags: ['autodocs'],
} satisfies Meta<typeof VisuallyHidden>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  args: { children: '스크린리더에만 읽히는 텍스트' },
}

/** 아이콘 버튼에 텍스트 이름을 실어주는 흔한 용례 — 시각적으로는 아이콘만 보인다 */
export const IconButtonLabel: Story = {
  render: () => (
    <button type="button" style={{ display: 'inline-flex', padding: 8 }}>
      <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <VisuallyHidden>추가</VisuallyHidden>
    </button>
  ),
}

/** asChild로 스킵 링크처럼 "포커스를 받을 때만 보여야 하는" 엘리먼트에 얹는 경우 —
 *  이 스토리에서는 클립이 항상 적용된 상태를 보여줄 뿐이다(포커스 시 노출은 소비자가
 *  :focus에서 직접 되돌려야 한다). */
export const AsChild: Story = {
  render: () => (
    <VisuallyHidden asChild>
      <a href="#main">본문으로 건너뛰기</a>
    </VisuallyHidden>
  ),
}
