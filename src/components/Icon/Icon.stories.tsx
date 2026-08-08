import type { Meta, StoryObj } from '@storybook/react-vite'
import { Icon } from './Icon'

const StarSvg = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path
      d="M12 3l2.6 5.9 6.4.6-4.9 4.3 1.5 6.3L12 16.9 6.4 20.1l1.5-6.3-4.9-4.3 6.4-.6z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const meta = {
  title: 'Primitives/Display/Icon',
  component: Icon,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
  },
  // IconProps.children은 필수(정확히 하나의 svg)라 meta 기본값을 안 주면 render만
  // 있는 스토리도 args를 다시 채우라고 타입 에러가 난다(Heading.stories.tsx의
  // level과 동일한 이유).
  args: { children: <StarSvg /> },
} satisfies Meta<typeof Icon>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  render: (args) => (
    <Icon {...args}>
      <StarSvg />
    </Icon>
  ),
}

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {(['xs', 'sm', 'md', 'lg'] as const).map((size) => (
        <Icon key={size} size={size}>
          <StarSvg />
        </Icon>
      ))}
    </div>
  ),
}

/** 텍스트 색을 바꾸면 아이콘도 같이 바뀐다 — currentColor를 따라간다 */
export const FollowsTextColor: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, color: 'crimson' }}>
      <Icon>
        <StarSvg />
      </Icon>
      <span>주변 텍스트와 같은 색</span>
    </div>
  ),
}

/** 라벨 없이 텍스트 옆에 붙는 장식 아이콘은 기본적으로 aria-hidden이다 */
export const DecorativeBesideLabel: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <Icon>
        <StarSvg />
      </Icon>
      <span>즐겨찾기</span>
    </div>
  ),
}

/** 단독으로 의미를 나르는 아이콘은 aria-label을 주면 접근성 트리에 노출된다 */
export const StandaloneWithLabel: Story = {
  args: { 'aria-label': '즐겨찾기' },
  render: (args) => (
    <Icon {...args}>
      <StarSvg />
    </Icon>
  ),
}
