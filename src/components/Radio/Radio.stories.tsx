import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Radio } from './Radio'

const meta = {
  title: 'Primitives/Form/Radio',
  component: Radio,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
  },
  args: { name: 'playground', children: '옵션 A' },
} satisfies Meta<typeof Radio>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/**
 * **md와 lg는 일부러 같은 크기(16px)입니다.** 사다리는 14/16/16px이고, 이 스토리에서
 * 두 번째와 세 번째가 똑같아 보이는 것은 고장이 아닙니다 — 체크 글리프는 커져도 읽기
 * 쉬워지지 않아 이 축이 md~lg 사이에서 할 일이 없다고 보고 값을 붙였습니다(스펙 §1-3).
 * 두 크기를 구분해야 한다면 함께 놓이는 컨트롤(Input/Button)의 높이가 그 일을 합니다.
 */
export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Radio {...args} size="sm" defaultChecked />
      <Radio {...args} size="md" defaultChecked />
      <Radio {...args} size="lg" defaultChecked />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Radio key={scheme} {...args} colorScheme={scheme} defaultChecked>
          {scheme}
        </Radio>
      ))}
    </div>
  ),
}

/** default / hover / focus / checked / disabled / invalid를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Radio {...args} name="states-default">
        기본
      </Radio>
      <Radio {...args} name="states-focus" autoFocus>
        포커스
      </Radio>
      <Radio {...args} name="states-checked" defaultChecked>
        체크됨
      </Radio>
      <Radio {...args} name="states-invalid" isInvalid>
        유효하지 않음
      </Radio>
      <Radio {...args} name="states-disabled" disabled>
        비활성
      </Radio>
      <Radio {...args} name="states-disabled-checked" disabled defaultChecked>
        비활성 + 체크됨
      </Radio>
    </div>
  ),
}

/** 라디오는 하나의 name을 공유할 때만 배타적으로 동작한다 */
export const Group: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <Radio {...args} value="free" defaultChecked>
        무료
      </Radio>
      <Radio {...args} value="pro">
        프로
      </Radio>
      <Radio {...args} value="enterprise">
        엔터프라이즈
      </Radio>
    </div>
  ),
}

/** 제어 컴포넌트 예시. checked를 넘기면 소비자가 상태를 직접 들고 있어야 한다 */
export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState('free')
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {(['free', 'pro'] as const).map((option) => (
          <Radio
            key={option}
            {...args}
            value={option}
            checked={value === option}
            onChange={() => setValue(option)}
          >
            {option}
          </Radio>
        ))}
      </div>
    )
  },
}
