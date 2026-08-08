import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox } from './Checkbox'

const meta = {
  title: 'Primitives/Form/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
    labelPlacement: { control: 'inline-radio', options: ['start', 'end'] },
  },
  args: { children: '이용약관에 동의합니다' },
} satisfies Meta<typeof Checkbox>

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
      <Checkbox {...args} size="sm" defaultChecked />
      <Checkbox {...args} size="md" defaultChecked />
      <Checkbox {...args} size="lg" defaultChecked />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Checkbox key={scheme} {...args} colorScheme={scheme} defaultChecked>
          {scheme}
        </Checkbox>
      ))}
    </div>
  ),
}

/** default / hover / focus / checked / indeterminate / disabled / invalid를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Checkbox {...args}>기본</Checkbox>
      <Checkbox {...args} autoFocus>
        포커스
      </Checkbox>
      <Checkbox {...args} defaultChecked>
        체크됨
      </Checkbox>
      <Checkbox {...args} indeterminate>
        일부 선택
      </Checkbox>
      <Checkbox {...args} isInvalid>
        유효하지 않음
      </Checkbox>
      <Checkbox {...args} disabled>
        비활성
      </Checkbox>
      <Checkbox {...args} disabled defaultChecked>
        비활성 + 체크됨
      </Checkbox>
    </div>
  ),
}

export const LabelPlacement: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Checkbox {...args} labelPlacement="end">
        뒤에
      </Checkbox>
      <Checkbox {...args} labelPlacement="start">
        앞에
      </Checkbox>
    </div>
  ),
}

/** 제어 컴포넌트 예시. checked를 넘기면 소비자가 상태를 직접 들고 있어야 한다 */
export const Controlled: Story = {
  render: (args) => {
    const [checked, setChecked] = useState(false)
    return (
      <Checkbox {...args} checked={checked} onChange={(event) => setChecked(event.target.checked)} />
    )
  },
}
