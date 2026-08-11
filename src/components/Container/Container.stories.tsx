import type { Meta, StoryObj } from '@storybook/react-vite'
import { Container } from './Container'

const meta = {
  title: 'Layout/Container',
  component: Container,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl', 'full'] },
    padding: { control: 'select', options: [0, 2, 4, 6, 8] },
  },
  args: {
    padding: 4,
    children: (
      <div style={{ background: 'var(--uikit-color-surface-subtle)', padding: 16 }}>
        컨테이너 내용
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--uikit-color-bg)', outline: '1px dashed var(--uikit-color-border)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Container>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: (args) => (
    <>
      {(['sm', 'md', 'lg', 'xl', 'full'] as const).map((size) => (
        <Container key={size} {...args} size={size}>
          <div style={{ background: 'var(--uikit-color-surface-subtle)', padding: 16 }}>{size}</div>
        </Container>
      ))}
    </>
  ),
}

export const NotCentered: Story = {
  args: { centered: false, size: 'sm' },
}

/** `asChild`로 페이지 껍데기 태그(main)를 직접 고른다 — 스펙 §2의 핵심 동기 */
export const AsMain: Story = {
  render: (args) => (
    <Container {...args} asChild>
      <main style={{ background: 'var(--uikit-color-surface-subtle)', padding: 16 }}>main 태그</main>
    </Container>
  ),
}
