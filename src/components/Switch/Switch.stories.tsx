import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Switch } from './Switch'

const meta = {
  title: 'Primitives/Form/Switch',
  component: Switch,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
    labelPlacement: { control: 'inline-radio', options: ['start', 'end'] },
  },
  args: { children: '알림 받기' },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <Switch {...args} size="sm" defaultChecked />
      <Switch {...args} size="md" defaultChecked />
      <Switch {...args} size="lg" defaultChecked />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Switch key={scheme} {...args} colorScheme={scheme} defaultChecked>
          {scheme}
        </Switch>
      ))}
    </div>
  ),
}

/** default / hover / focus / checked / disabled를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Switch {...args}>기본</Switch>
      <Switch {...args} autoFocus>
        포커스
      </Switch>
      <Switch {...args} defaultChecked>
        켜짐
      </Switch>
      <Switch {...args} disabled>
        비활성
      </Switch>
      <Switch {...args} disabled defaultChecked>
        비활성 + 켜짐
      </Switch>
    </div>
  ),
}

export const LabelPlacement: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Switch {...args} labelPlacement="end">
        뒤에
      </Switch>
      <Switch {...args} labelPlacement="start">
        앞에
      </Switch>
    </div>
  ),
}

/** 제어 컴포넌트 예시. checked를 넘기면 소비자가 상태를 직접 들고 있어야 한다 */
export const Controlled: Story = {
  render: (args) => {
    const [checked, setChecked] = useState(false)
    return (
      <Switch {...args} checked={checked} onChange={(event) => setChecked(event.target.checked)} />
    )
  },
}
