import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card } from './Card'
import * as barrel from '../../index'
import '../../styles/tokens.css'

describe('Card', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<Card>내용</Card>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('defaults to the outline variant', () => {
    render(<Card>내용</Card>)
    expect(screen.getByText('내용')).toHaveAttribute('data-variant', 'outline')
  })

  it('reflects variant in a data attribute', () => {
    render(<Card variant="elevated">내용</Card>)
    expect(screen.getByText('내용')).toHaveAttribute('data-variant', 'elevated')
  })

  /*
   * 스펙 §2-1의 표가 못박은 유일한 계약이다 — 어느 variant가 어느 토큰을 읽는가.
   * data-variant 속성만 확인하면 elevated가 실수로 --uikit-shadow-xl을 읽어도,
   * filled가 --uikit-color-surface를 읽어도 초록불이 된다.
   *
   * 여기 넣은 네 속성은 전부 진짜 롱핸드거나(background-color, border-top-color)
   * 애초에 숏핸드가 아니어서(box-shadow) jsdom이 선언값을 그대로 보존한다 — 실측으로
   * 확인했고, 나중 규칙이 앞 규칙을 덮는 것도(예: 기본 .card의 box-shadow: none을
   * elevated가 덮는 것) 그대로 반영된다. `border-color`(4방향 숏핸드)는 var()가 들어가면
   * 통째로 무너지므로 쓰지 않는다 — Badge가 CSSOM을 직접 뒤져야 했던 이유고, Card는
   * CSS 쪽을 롱핸드로 펴서 그 우회 자체를 없앴다.
   */
  it('reads the token each variant is specified to read', () => {
    const cases = [
      {
        variant: 'outline' as const,
        backgroundColor: 'var(--uikit-color-surface)',
        borderTopColor: 'var(--uikit-color-border)',
        boxShadow: 'none',
      },
      {
        variant: 'elevated' as const,
        backgroundColor: 'var(--uikit-color-surface)',
        borderTopColor: 'rgba(0, 0, 0, 0)',
        boxShadow: 'var(--uikit-shadow-md)',
      },
      {
        variant: 'filled' as const,
        backgroundColor: 'var(--uikit-color-surface-subtle)',
        borderTopColor: 'rgba(0, 0, 0, 0)',
        boxShadow: 'none',
      },
    ]

    const { rerender } = render(<Card variant={cases[0].variant}>매핑</Card>)
    for (const { variant, backgroundColor, borderTopColor, boxShadow } of cases) {
      rerender(<Card variant={variant}>매핑</Card>)
      const computed = getComputedStyle(screen.getByText('매핑'))
      expect(computed.backgroundColor).toBe(backgroundColor)
      expect(computed.borderTopColor).toBe(borderTopColor)
      expect(computed.boxShadow).toBe(boxShadow)
    }
  })

  // 스펙 §2-1 "세 variant 모두 테두리를 깔고 색만 바꿔 박스 크기가 흔들리지 않는다".
  // variant 규칙이 실수로 `border: none`이나 `border-width: 0`을 쓰면 여기서 걸린다.
  it('keeps the same border width across all three variants so the box never shifts', () => {
    const { rerender } = render(<Card variant="outline">두께</Card>)
    for (const variant of ['outline', 'elevated', 'filled'] as const) {
      rerender(<Card variant={variant}>두께</Card>)
      const computed = getComputedStyle(screen.getByText('두께'))
      expect(computed.borderTopWidth).toBe('var(--uikit-border-width-thin)')
      expect(computed.borderBottomWidth).toBe('var(--uikit-border-width-thin)')
      expect(computed.borderTopStyle).toBe('solid')
    }
  })

  // 스펙 §2-2 — Card 자신은 여백을 갖지 않는다(full-bleed). 이게 깨지면
  // <Card><img/></Card>의 이미지 좌우에 여백이 남는다.
  it('declares no padding of its own so a full-bleed child touches the edge', () => {
    render(<Card>여백없음</Card>)
    const computed = getComputedStyle(screen.getByText('여백없음'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      // 선언이 하나도 없을 때 jsdom이 돌려주는 초기값이다(실측). '0px'가 아니라 '0'이다.
      expect(computed[side]).toBe('0')
    }
  })

  /*
   * Layer 2(className) 회귀 테스트 — .card[data-variant='x']처럼 컴파운드로 남으면
   * (0,2,0)이라 소비자의 단일 class가 항상 진다.
   *
   * 리뷰 1라운드 — 전에는 filled 하나만 확인했다. 리뷰어가 outline 규칙에서 :where()를
   * 떼어냈는데 스위트가 전부 초록이었다. outline은 **기본 variant**라 가장 많이 쓰이는
   * 규칙이고, 그게 (0,2,0)으로 퇴행하면 소비자가 카드 테두리 색을 못 바꾼다. variant
   * 규칙 세 개가 각자 실제로 선언하는 속성으로 셋 다 확인한다.
   */
  it.each([
    {
      variant: 'outline' as const,
      property: 'borderTopColor' as const,
      internal: 'var(--uikit-color-border)',
      consumerCss: 'border-top-color: rgb(1, 2, 3)',
    },
    {
      variant: 'elevated' as const,
      property: 'boxShadow' as const,
      internal: 'var(--uikit-shadow-md)',
      consumerCss: 'box-shadow: 0 0 0 1px rgb(1, 2, 3)',
    },
    {
      variant: 'filled' as const,
      property: 'backgroundColor' as const,
      internal: 'var(--uikit-color-surface-subtle)',
      consumerCss: 'background-color: rgb(1, 2, 3)',
    },
  ])(
    'lets a consumer class win over the internal $variant variant rule',
    ({ variant, property, internal, consumerCss }) => {
      render(
        <Card variant={variant} className="consumer-card-override">
          덮어쓰기
        </Card>,
      )
      const card = screen.getByText('덮어쓰기')
      expect(getComputedStyle(card)[property]).toBe(internal)

      const consumerStyle = document.createElement('style')
      consumerStyle.setAttribute('data-test-consumer-style', '')
      consumerStyle.textContent = `.consumer-card-override { ${consumerCss}; }`
      document.head.appendChild(consumerStyle)

      expect(getComputedStyle(card)[property]).not.toBe(internal)
      expect(getComputedStyle(card)[property]).toContain('rgb(1, 2, 3)')
    },
  )

  it('renders <article> in place of the wrapper when asChild is set', () => {
    render(
      <Card asChild variant="elevated" data-testid="article">
        <article>기사</article>
      </Card>,
    )
    const article = screen.getByTestId('article')
    expect(article.tagName).toBe('ARTICLE')
    expect(article).toHaveAttribute('data-variant', 'elevated')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Card ref={ref}>내용</Card>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Card className="extra">내용</Card>)
    expect(screen.getByText('내용').className).toMatch(/\bextra$/)
  })
})

/*
 * Tier 2에서 컴포넌트 7개가 구현·테스트·리뷰를 다 통과하고도 src/index.ts에 없어
 * 소비자에게 전혀 도달하지 못한 적이 있다(스펙 §6). 각 컴포넌트 테스트는 상대 경로로
 * import하기 때문에 그 상태를 절대 잡아내지 못한다 — 패키지가 실제로 노출하는 유일한
 * 진입점에서 다시 한 번 확인한다.
 */
describe('barrel (src/index.ts)', () => {
  it('exports all four Card components', () => {
    for (const name of ['Card', 'CardHeader', 'CardBody', 'CardFooter']) {
      expect(barrel, `${name}이 배럴에 없다`).toHaveProperty(name)
    }
  })

  it('renders a full card composed only from barrel exports', () => {
    render(
      <barrel.Card variant="elevated">
        <barrel.CardHeader>제목</barrel.CardHeader>
        <barrel.CardBody>본문</barrel.CardBody>
        <barrel.CardFooter>바닥</barrel.CardFooter>
      </barrel.Card>,
    )
    expect(screen.getByText('제목')).toBeInTheDocument()
    expect(screen.getByText('본문')).toBeInTheDocument()
    expect(screen.getByText('바닥')).toBeInTheDocument()
  })
})
