import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProgressBar } from './ProgressBar'

const meta = {
  title: 'Primitives/Status/ProgressBar',
  component: ProgressBar,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
  },
  args: { value: 60, 'aria-label': '진행률' },
  parameters: { fixedWidth: 480 },
} satisfies Meta<typeof ProgressBar>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      <ProgressBar {...args} size="sm" />
      <ProgressBar {...args} size="md" />
      <ProgressBar {...args} size="lg" />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <ProgressBar key={scheme} {...args} colorScheme={scheme} />
      ))}
    </div>
  ),
}

export const Indeterminate: Story = {
  args: { value: undefined, 'aria-label': '불러오는 중' },
}

export const WithVisibleValue: Story = {
  args: { showValue: true, 'aria-label': '업로드 진행률' },
}
