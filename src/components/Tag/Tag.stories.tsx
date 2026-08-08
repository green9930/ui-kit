import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Tag } from './Tag'

const meta = {
  title: 'Primitives/Display/Tag',
  component: Tag,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['solid', 'subtle', 'outline'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
  },
  args: { children: 'React' },
} satisfies Meta<typeof Tag>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12 }}>
      {(['solid', 'subtle', 'outline'] as const).map((variant) => (
        <Tag key={variant} {...args} variant={variant} />
      ))}
    </div>
  ),
}

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Tag key={size} {...args} size={size} />
      ))}
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Tag key={scheme} {...args} colorScheme={scheme} onRemove={() => {}} />
      ))}
    </div>
  ),
}

/** onRemove가 있을 때만 X 버튼이 나온다 — Badge와 Tag를 가르는 유일한 축 */
export const Removable: Story = {
  render: () => {
    const [tags, setTags] = useState(['React', 'TypeScript', 'Vite'])
    return (
      <div style={{ display: 'flex', gap: 8 }}>
        {tags.map((tag) => (
          <Tag key={tag} onRemove={() => setTags((prev) => prev.filter((t) => t !== tag))}>
            {tag}
          </Tag>
        ))}
      </div>
    )
  },
}

export const Disabled: Story = {
  args: { isDisabled: true },
  render: (args) => (
    <div style={{ display: 'flex', gap: 12 }}>
      <Tag {...args} />
      <Tag {...args} onRemove={() => {}} />
    </div>
  ),
}

export const Round: Story = {
  args: { isRound: true },
}
