import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from './Card'
import { CardHeader } from './CardHeader'
import { CardBody } from './CardBody'
import { CardFooter } from './CardFooter'

const meta = {
  title: 'Surface/Card',
  component: Card,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['outline', 'elevated', 'filled'] },
  },
  args: {
    variant: 'outline',
    children: (
      <>
        <CardHeader>결제 정보</CardHeader>
        <CardBody>카드 번호와 청구지 주소를 확인하세요.</CardBody>
        <CardFooter>마지막 수정: 어제</CardFooter>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--uikit-color-bg)', padding: 24, maxWidth: 420 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** 스펙 §2-1의 세 축 — 색 농도가 아니라 "떠 있는 정도"다 */
export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['outline', 'elevated', 'filled'] as const).map((variant) => (
        <Card key={variant} {...args} variant={variant}>
          <CardHeader>{variant}</CardHeader>
          <CardBody>세 variant 모두 투명 테두리를 깔고 색만 바꿔 박스 크기가 흔들리지 않는다.</CardBody>
        </Card>
      ))}
    </div>
  ),
}

/**
 * **Card 자신에게는 `padding` prop이 없다**(스펙 §2-2). 여백을 하위 3개가 갖기 때문에
 * 카드 상단 전면 이미지가 좌우 여백 없이 모서리까지 닿는다 — Card에 여백이 있었다면
 * 불가능한 구성이다.
 *
 * 이미지 위쪽 모서리를 카드 반경대로 깎고 싶으면 소비자가 직접 `overflow: hidden`을
 * 준다. 라이브러리가 걸지 않는 이유는 스펙 §2-4에 있다 — 카드 안 입력 컨트롤의
 * 포커스 링(box-shadow로 그린 3px)까지 같이 잘려 WCAG 2.4.7이 걸린다.
 */
export const FullBleedImage: Story = {
  render: (args) => (
    <Card {...args}>
      <div
        style={{
          height: 120,
          background: 'var(--uikit-color-surface-subtle)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        전면 이미지 자리 (좌우 여백 없음)
      </div>
      <CardBody>이미지 아래 본문에는 CardBody의 여백이 붙는다.</CardBody>
    </Card>
  ),
}

/**
 * 반대급부 — 하위 컴포넌트 없이 쓰면 **내용이 테두리에 그대로 붙는다.** 버그가 아니라
 * 규약이다(스펙 §2-2). 여백이 필요하면 `CardBody`로 감싼다.
 */
export const WithoutSubcomponents: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Card {...args}>여백 없이 테두리에 붙는다 — 이게 기본 동작이다</Card>
      <Card {...args}>
        <CardBody>CardBody로 감싸면 카드 기본 여백이 붙는다</CardBody>
      </Card>
    </div>
  ),
}

/** 구분선은 기본 참이고 `divider={false}`로 끈다(스펙 §2-3) */
export const WithoutDividers: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader divider={false}>구분선 없는 헤더</CardHeader>
      <CardBody>헤더/푸터의 구분선을 끄면 여백만 남는다.</CardBody>
      <CardFooter divider={false}>구분선 없는 푸터</CardFooter>
    </Card>
  ),
}

/** 하위 3개의 `padding`은 간격 토큰 키만 받는다. `padding={0}`과 미지정은 다르다 */
export const CustomPadding: Story = {
  render: (args) => (
    <Card {...args}>
      <CardHeader padding={2}>padding=2</CardHeader>
      <CardBody padding={8}>padding=8</CardBody>
      <CardFooter padding={0}>padding=0 (미지정과 다르다 — 여백이 아예 없다)</CardFooter>
    </Card>
  ),
}

/**
 * `asChild`는 넷 다 갖는다. 클릭 가능한 카드는 `<Card asChild><a href>`로 소비자가
 * 만든다 — 라이브러리에 `interactive` prop이 없는 이유는 스펙 §2-4에 있다.
 */
export const AsSemanticTags: Story = {
  render: (args) => (
    <Card {...args} asChild>
      <article>
        <CardHeader asChild>
          <header>article + header</header>
        </CardHeader>
        <CardBody asChild>
          <section>section 본문</section>
        </CardBody>
        <CardFooter asChild>
          <footer>footer</footer>
        </CardFooter>
      </article>
    </Card>
  ),
}
