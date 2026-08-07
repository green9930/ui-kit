import type { Meta, StoryObj } from '@storybook/react-vite'
import { IconButton } from './IconButton'

const StarIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 1.5 10 6l4.5.4-3.4 3 1 4.4L8 11.5 3.9 13.8l1-4.4-3.4-3L6 6z" />
  </svg>
)

const meta = {
  title: 'Primitives/Action/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['solid', 'outline', 'ghost'],
    },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
  },
  args: { 'aria-label': '즐겨찾기에 추가', children: <StarIcon /> },
} satisfies Meta<typeof IconButton>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <IconButton {...args} variant="solid" />
      <IconButton {...args} variant="outline" />
      <IconButton {...args} variant="ghost" />
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <IconButton {...args} size="sm" />
      <IconButton {...args} size="md" />
      <IconButton {...args} size="lg" />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['solid', 'outline', 'ghost'] as const).map((variant) => (
        <div key={variant} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map(
            (scheme) => (
              <IconButton key={scheme} {...args} variant={variant} colorScheme={scheme} />
            ),
          )}
        </div>
      ))}
    </div>
  ),
}

export const Round: Story = {
  args: { isRound: true },
}

/** default / hover / focus / disabled / loading을 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <IconButton {...args} />
      <IconButton {...args} disabled />
      <IconButton {...args} isLoading />
      <IconButton {...args} autoFocus />
    </div>
  ),
}
