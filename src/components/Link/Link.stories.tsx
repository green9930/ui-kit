import type { Meta, StoryObj } from '@storybook/react-vite'
import { Link } from './Link'

const meta = {
  title: 'Primitives/Action/Link',
  component: Link,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['inline', 'standalone'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
    underline: { control: 'inline-radio', options: ['always', 'hover', 'none'] },
  },
  args: { href: '#', children: '자세히 알아보기' },
} satisfies Meta<typeof Link>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** inline은 문장 속에 흐르고, standalone은 독립된 요소로 놓인다 */
export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <p>
        이 문서는 <Link {...args} variant="inline" /> 를 참고해 작성되었습니다.
      </p>
      <Link {...args} variant="standalone" />
    </div>
  ),
}

export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Link key={scheme} {...args} colorScheme={scheme} />
      ))}
    </div>
  ),
}

/** always/hover/none을 inline·standalone 각각에서 비교한다 */
export const UnderlineMatrix: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['inline', 'standalone'] as const).map((variant) => (
        <div key={variant} style={{ display: 'flex', gap: 16 }}>
          {(['always', 'hover', 'none'] as const).map((underline) => (
            <Link key={underline} {...args} variant={variant} underline={underline}>
              {variant}/{underline}
            </Link>
          ))}
        </div>
      ))}
    </div>
  ),
}

export const External: Story = {
  args: { isExternal: true, href: 'https://example.com' },
}

/** target/rel을 이미 넘긴 경우 isExternal이 값을 덮어쓰지 않고 보태기만 한다 */
export const ExternalWithExplicitRelAndTarget: Story = {
  args: {
    isExternal: true,
    href: 'https://example.com',
    rel: 'author',
    target: '_self',
  },
}

export const AsChild: Story = {
  render: (args) => (
    <Link {...args} asChild isExternal>
      <a href="https://example.com">라우터 Link 컴포넌트를 흉내낸 anchor</a>
    </Link>
  ),
}

/** default / hover / focus / visited를 한 화면에서 비교한다 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <Link {...args}>Default</Link>
      <Link {...args} autoFocus>
        Focused
      </Link>
    </div>
  ),
}
