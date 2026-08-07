import type { Meta, StoryObj } from '@storybook/react-vite'
import { ErrorMessage } from './ErrorMessage'

const meta = {
  title: 'Primitives/Form/ErrorMessage',
  component: ErrorMessage,
  tags: ['autodocs'],
  args: { children: '이메일 형식이 올바르지 않습니다' },
} satisfies Meta<typeof ErrorMessage>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/*
 * Input과 나란히 두어 실사용 배선을 보여준다. Tier 1은 서로 import하지 않으므로
 * 실제 Input 대신 같은 모양만 흉내낸 순수 마크업을 쓴다.
 */
export const WithFormControl: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <label htmlFor="email" style={{ fontWeight: 500, fontSize: 14 }}>
        이메일
      </label>
      <input
        id="email"
        aria-invalid="true"
        aria-describedby="email-error"
        defaultValue="not-an-email"
        style={{ borderColor: 'crimson' }}
      />
      <ErrorMessage {...args} id="email-error" />
    </div>
  ),
}
