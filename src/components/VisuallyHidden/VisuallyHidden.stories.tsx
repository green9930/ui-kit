import type { Meta, StoryObj } from '@storybook/react-vite'
import { VisuallyHidden } from './VisuallyHidden'

const meta = {
  title: 'Primitives/Utility/VisuallyHidden',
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

/**
 * asChild로 이미 존재하는 포커서블한 엘리먼트(여기서는 <a>) 위에 클립을 직접
 * 얹는 경우 — 새 span으로 감싸지 않고 그 엘리먼트 자신이 시각적으로만 숨겨진다.
 *
 * 주의: 이 클립은 무조건적이다. 스킵 링크처럼 "포커스를 받으면 다시 보여야 하는"
 * 용도로 쓰려면 이 컴포넌트만으로는 부족하다 — 리뷰 라운드 1 M7 이전에는 이 스토리가
 * 스킵 링크 예시로 소개됐지만, 포커스 시 노출을 되돌리는 탈출 경로가 코드 어디에도
 * 없어 실제로는 동작하지 않는 스킵 링크였다. 그런 용도가 필요하면 소비자가 자기
 * 스타일시트에 `:focus` 오버라이드를 직접 추가해야 한다.
 */
export const AsChild: Story = {
  render: () => (
    <VisuallyHidden asChild>
      <a href="#main">보조 내비게이션 링크(시각적으로는 숨김)</a>
    </VisuallyHidden>
  ),
}
