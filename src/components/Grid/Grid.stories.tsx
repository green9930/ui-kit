import type { Meta, StoryObj } from '@storybook/react-vite'
import { Grid } from './Grid'

const card = (label: string) => (
  <div
    key={label}
    style={{
      display: 'grid',
      placeItems: 'center',
      height: 80,
      background: 'var(--uikit-color-surface-subtle)',
      border: '1px solid var(--uikit-color-border)',
      borderRadius: 6,
    }}
  >
    {label}
  </div>
)

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  tags: ['autodocs'],
  args: { gap: 4, children: Array.from({ length: 6 }, (_, i) => card(`${i + 1}`)) },
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

export const FixedColumns: Story = {
  args: { columns: 3 },
}

/** columns를 생략하고 minItemWidth만 주면 반응형 auto-fill로 채운다(Grid.tsx 우선순위 결정 참고) */
export const AutoFill: Story = {
  args: { minItemWidth: '10rem' },
}

/** columns(숫자)가 minItemWidth와 함께 오면 숫자가 이긴다 — 카드 6개가 4열 고정으로 배치된다 */
export const NumericColumnsWinsOverMinItemWidth: Story = {
  args: { columns: 4, minItemWidth: '10rem' },
}

export const IndependentColumnAndRowGap: Story = {
  args: { columns: 3, gap: undefined, columnGap: 8, rowGap: 1 },
}
