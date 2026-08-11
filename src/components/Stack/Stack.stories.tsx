import type { Meta, StoryObj } from '@storybook/react-vite'
import { Stack } from './Stack'

const swatch = (label: string) => (
  <div
    key={label}
    style={{
      display: 'grid',
      placeItems: 'center',
      width: 64,
      height: 64,
      background: 'var(--uikit-color-surface-subtle)',
      border: '1px solid var(--uikit-color-border)',
      borderRadius: 6,
    }}
  >
    {label}
  </div>
)

const meta = {
  title: 'Layout/Stack',
  component: Stack,
  tags: ['autodocs'],
  argTypes: {
    direction: { control: 'inline-radio', options: ['row', 'column'] },
    gap: { control: 'select', options: [0, 1, 2, 3, 4, 6, 8] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end', 'stretch', 'baseline'] },
    justify: {
      control: 'inline-radio',
      options: ['start', 'center', 'end', 'between', 'around', 'evenly'],
    },
  },
  args: { gap: 4, children: [swatch('1'), swatch('2'), swatch('3')] },
} satisfies Meta<typeof Stack>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Row: Story = {
  args: { direction: 'row' },
}

export const Gaps: Story = {
  render: () => (
    <Stack gap={0} direction="column">
      {[0, 1, 2, 4, 8].map((gap) => (
        <Stack key={gap} direction="row" gap={gap as 0 | 1 | 2 | 4 | 8}>
          {swatch(`gap=${gap}`)}
          {swatch('b')}
        </Stack>
      ))}
    </Stack>
  ),
}

/** `asChild`로 래퍼 div 없이 시맨틱 태그(ul)를 직접 고른다 — 스펙 §2의 핵심 동기. */
export const AsChildList: Story = {
  render: () => (
    <Stack asChild gap={2}>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        <li>{swatch('a')}</li>
        <li>{swatch('b')}</li>
      </ul>
    </Stack>
  ),
}
