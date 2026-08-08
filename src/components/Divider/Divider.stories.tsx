import type { Meta, StoryObj } from '@storybook/react-vite'
import { Divider } from './Divider'

const meta = {
  title: 'Primitives/Status/Divider',
  component: Divider,
  tags: ['autodocs'],
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    variant: { control: 'inline-radio', options: ['solid', 'dashed'] },
  },
} satisfies Meta<typeof Divider>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  parameters: { fixedWidth: 480 },
}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16, width: 480 }}>
      <Divider {...args} variant="solid" />
      <Divider {...args} variant="dashed" />
    </div>
  ),
}

export const Vertical: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, height: 48, alignItems: 'stretch' }}>
      <span>왼쪽</span>
      <Divider {...args} orientation="vertical" />
      <span>오른쪽</span>
    </div>
  ),
}

export const WithLabel: Story = {
  args: { label: 'OR' },
  parameters: { fixedWidth: 480 },
}

/** vertical + label(리뷰 라운드 1 이후 지원) — 세로 방향으로 렌더되되 텍스트 자체는
 *  돌리지 않는다. */
export const VerticalWithLabel: Story = {
  render: (args) => (
    <div style={{ display: 'flex', height: 160, alignItems: 'stretch' }}>
      <Divider {...args} orientation="vertical" label="OR" />
    </div>
  ),
}
