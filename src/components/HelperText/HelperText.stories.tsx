import type { Meta, StoryObj } from '@storybook/react-vite'
import { HelperText } from './HelperText'

const meta = {
  title: 'Primitives/Form/HelperText',
  component: HelperText,
  tags: ['autodocs'],
  args: { children: '8자 이상, 숫자를 하나 이상 포함하세요' },
} satisfies Meta<typeof HelperText>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/*
 * Label과 나란히 두어 색이 아니라 크기로만 구분된다는 걸 보여준다. Tier 1 컴포넌트는
 * 서로 import하지 않는다는 규약(§ Global Constraints)이 스토리에도 적용되므로,
 * 실제 Label 컴포넌트 대신 순수 마크업으로 같은 레이아웃만 흉내낸다.
 */
export const WithLabel: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label htmlFor="password" style={{ fontWeight: 500, fontSize: 14 }}>
        비밀번호
      </label>
      <input id="password" type="password" />
      <HelperText {...args} />
    </div>
  ),
}
