import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card } from './Card'
import { CardHeader } from './CardHeader'
import { CardBody } from './CardBody'
import { CardFooter } from './CardFooter'
import * as barrel from '../../index'
import { dropShadowLayer, shadowLayers } from '../../../test-utils/shadowLayers'
import '../../styles/tokens.css'

/*
 * 드롭 섀도 한 층의 기대값. 어느 기하 토큰을 읽는지까지 못박는다 — elevated가 sm 기하로
 * 조용히 내려앉으면 "elevated가 가장 떠 있다"는 §5의 서열이 깨지는데, 강도 토큰만
 * 확인해서는 잡히지 않는다. 헬퍼 자체는 Alert와 공유하므로 test-utils에 있다.
 */
const dropLayer = (geometryToken: string, strengthToken: string) =>
  dropShadowLayer('--uikit-card-shadow-color', geometryToken, strengthToken)

const DROP_SM = dropLayer(
  'var(--uikit-shadow-geometry-sm)',
  'var(--uikit-shadow-strength-sm)',
)
const DROP_MD = [
  dropLayer('var(--uikit-shadow-geometry-md-1)', 'var(--uikit-shadow-strength-md)'),
  dropLayer('var(--uikit-shadow-geometry-md-2)', 'var(--uikit-shadow-strength-md)'),
]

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
        shadowTint: 'var(--uikit-color-surface)',
      },
      {
        variant: 'elevated' as const,
        backgroundColor: 'var(--uikit-color-surface)',
        borderTopColor: 'rgba(0, 0, 0, 0)',
        shadowTint: 'var(--uikit-color-surface)',
      },
      {
        variant: 'filled' as const,
        backgroundColor: 'var(--uikit-card-filled-bg)',
        borderTopColor: 'rgba(0, 0, 0, 0)',
        shadowTint: 'var(--uikit-card-filled-bg)',
      },
    ]

    const { rerender } = render(<Card variant={cases[0].variant}>매핑</Card>)
    for (const { variant, backgroundColor, borderTopColor, shadowTint } of cases) {
      rerender(<Card variant={variant}>매핑</Card>)
      const computed = getComputedStyle(screen.getByText('매핑'))
      expect(computed.backgroundColor).toBe(backgroundColor)
      expect(computed.borderTopColor).toBe(borderTopColor)
      /*
       * 그림자 색조 스펙 §4의 표 — 그림자가 **어느 면의 색**을 어둡게 만든 것인지.
       * filled가 배경만 자기 토큰으로 바꾸고 색조는 surface에 남겨두면 filled에서만
       * 그림자가 다른 면의 색을 쓰게 된다. 커스텀 프로퍼티 캐스케이드는 jsdom에서
       * 정상 동작한다(실측 — variant 규칙의 재정의가 그대로 읽힌다).
       *
       * 여기까지가 jsdom이 확인해 줄 수 있는 전부다. color-mix가 실제로 무슨 색으로
       * 합성되는지는 jsdom이 풀지 못하므로(var() 참조 문자열을 그대로 돌려준다)
       * 단언하지 않는다 — 스펙 §4의 측정표가 그 숫자들의 유일한 기록이다.
       */
      expect(computed.getPropertyValue('--uikit-card-shadow-tint'), variant).toBe(shadowTint)
    }
  })

  /*
   * 스펙 §2 — 드롭 섀도와 다크의 inset 림을 **한 선언**에 쉼표로 잇는다. 라이트의 림이
   * `0 0 #0000` no-op이라 @media도 테마별 규칙도 없다(드롭은 두 테마 모두 켜져 있고
   * 강도만 다르다). 그래서 "림 층이 있는가"는 다크의 윗림이 통째로 걸린 계약이고,
   * 누가 라이트에서 무의미해 보이는 `var(--uikit-shadow-rim)`을 지우면 여기서 걸린다.
   *
   * 층 수와 각 층이 읽는 강도 토큰까지 못박아 elevated(md 2층) ↔ outline/filled(sm 1층)의
   * 서열도 함께 지킨다(스펙 §5).
   */
  it('layers the theme rim and the tinted drop shadow into a single box-shadow', () => {
    const cases = [
      { variant: 'outline' as const, drops: [DROP_SM] },
      { variant: 'filled' as const, drops: [DROP_SM] },
      { variant: 'elevated' as const, drops: DROP_MD },
    ]

    const { rerender } = render(<Card variant={cases[0].variant}>층</Card>)
    for (const { variant, drops } of cases) {
      rerender(<Card variant={variant}>층</Card>)
      const layers = shadowLayers(getComputedStyle(screen.getByText('층')).boxShadow)
      expect(layers[0], variant).toBe('var(--uikit-shadow-rim)')
      expect(layers.slice(1), variant).toEqual(drops)
    }
  })

  /*
   * 스펙 §5 — 그림자는 Card라는 면 전체가 갖는 성질이라 안쪽 구획에는 붙이지 않는다.
   * 붙으면 카드가 여러 겹으로 보인다. `--uikit-card-shadow-tint`는 커스텀 프로퍼티라
   * 자식에게 상속되지만 그것만으로는 아무것도 그리지 않는다 — box-shadow 선언이
   * 생겼는지만 본다. 선언이 하나도 없는 엘리먼트의 계산값은 `none`이 아니라 빈
   * 문자열이다(실측).
   */
  it('gives the three inner sections no shadow of their own', () => {
    render(
      <Card variant="elevated">
        <CardHeader>제목</CardHeader>
        <CardBody>본문</CardBody>
        <CardFooter>바닥</CardFooter>
      </Card>,
    )
    for (const text of ['제목', '본문', '바닥']) {
      expect(getComputedStyle(screen.getByText(text)).boxShadow, text).toBe('')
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
   * Task 1이 만든 --uikit-card-radius를 실제로 읽는지. 전체 브랜치 리뷰(M-5)까지 이
   * 토큰에는 테스트가 하나도 없었다 — 리터럴을 박거나 --uikit-alert-radius를 잘못 읽어도
   * 아무도 몰랐다.
   *
   * 네 모서리 롱핸드로 단언하는 이유는 CSS 쪽 주석과 같다: `border-radius` 숏핸드
   * 읽기는 롱핸드 쪽 캐스케이드를 반영하지 못해서, 숏핸드로 단언하면 소비자 오버라이드
   * 검증이 "통과할 수밖에 없는" 테스트가 된다. 바로 아래 테스트가 이 단언이 실제로
   * 캐스케이드를 따라가는지 확인한다(Alert.test.tsx:193-258이 같은 쌍을 갖고 있다).
   */
  const RADIUS_CORNERS = [
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
  ] as const

  it('reads the card radius token on all four corners', () => {
    render(<Card>반경</Card>)
    const computed = getComputedStyle(screen.getByText('반경'))
    for (const corner of RADIUS_CORNERS) {
      expect(computed[corner], corner).toBe('var(--uikit-card-radius)')
    }
  })

  it.each(RADIUS_CORNERS.map((corner) => ({ corner })))(
    'reflects a consumer $corner override in what it asserts',
    ({ corner }) => {
      render(<Card className="consumer-card-radius">반경 덮어쓰기</Card>)
      const card = screen.getByText('반경 덮어쓰기')
      expect(getComputedStyle(card)[corner]).toBe('var(--uikit-card-radius)')

      // camelCase → kebab-case (borderTopLeftRadius → border-top-left-radius)
      const property = corner.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
      const consumerStyle = document.createElement('style')
      consumerStyle.setAttribute('data-test-consumer-style', '')
      consumerStyle.textContent = `.consumer-card-radius { ${property}: 99px; }`
      document.head.appendChild(consumerStyle)

      expect(getComputedStyle(card)[corner]).toBe('99px')
      // 나머지 세 모서리는 그대로여야 한다 — 한 모서리만 덮은 것이 맞는지 확인한다.
      for (const other of RADIUS_CORNERS.filter((c) => c !== corner)) {
        expect(getComputedStyle(card)[other], other).toBe('var(--uikit-card-radius)')
      }
    },
  )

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
      internalFragment: 'var(--uikit-color-border)',
      consumerCss: 'border-top-color: rgb(1, 2, 3)',
    },
    {
      /*
       * elevated의 그림자는 이제 여러 층짜리 선언이고 jsdom이 CSS 쪽 줄바꿈까지 그대로
       * 돌려주므로 전체 문자열 동등비교는 서식에 결합된다. 그 규칙만이 선언하는
       * 조각(md 강도 토큰)이 사라졌는지로 승패를 본다 — outline/filled 규칙도, 바닥값인
       * `.card`의 sm 층도 이 조각을 갖지 않아 구분이 된다.
       */
      variant: 'elevated' as const,
      property: 'boxShadow' as const,
      internalFragment: 'var(--uikit-shadow-strength-md)',
      consumerCss: 'box-shadow: 0 0 0 1px rgb(1, 2, 3)',
    },
    {
      variant: 'filled' as const,
      property: 'backgroundColor' as const,
      internalFragment: 'var(--uikit-card-filled-bg)',
      consumerCss: 'background-color: rgb(1, 2, 3)',
    },
  ])(
    'lets a consumer class win over the internal $variant variant rule',
    ({ variant, property, internalFragment, consumerCss }) => {
      render(
        <Card variant={variant} className="consumer-card-override">
          덮어쓰기
        </Card>,
      )
      const card = screen.getByText('덮어쓰기')
      expect(getComputedStyle(card)[property]).toContain(internalFragment)

      const consumerStyle = document.createElement('style')
      consumerStyle.setAttribute('data-test-consumer-style', '')
      consumerStyle.textContent = `.consumer-card-override { ${consumerCss}; }`
      document.head.appendChild(consumerStyle)

      expect(getComputedStyle(card)[property]).not.toContain(internalFragment)
      expect(getComputedStyle(card)[property]).toContain('rgb(1, 2, 3)')
    },
  )

  /*
   * 바로 위 테스트는 variant 규칙이 (0,1,0)인지만 본다. 그림자의 바닥값 sm 층은 variant
   * 규칙이 아니라 `.card` 본체에 있어 그 커버리지 밖이다 — outline/filled를 쓰는 소비자가
   * 그림자를 끄거나 바꿀 수 있는지는 여기서 확인한다. `.card`가 실수로
   * `.card:not(...)`처럼 조건을 붙여 (0,2,0)이 되면 소비자가 카드 그림자를 못 끈다.
   */
  it('lets a consumer class turn the default shadow off', () => {
    render(<Card className="consumer-card-shadow">그림자 끄기</Card>)
    const card = screen.getByText('그림자 끄기')
    expect(getComputedStyle(card).boxShadow).toContain('var(--uikit-shadow-strength-sm)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-card-shadow { box-shadow: none; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(card).boxShadow).toBe('none')
  })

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
 * 그림자 토큰 자체의 테스트. 별도 파일을 열지 않고 여기 두는 이유는 Card가 이 네 토큰의
 * 첫 소비자이기 때문이다(Alert가 뒤따른다). 위 Card 테스트는 "어느 토큰을 읽는가"만
 * 보므로, 토큰 **값**이 바뀌는 회귀는 전부 이 블록이 잡는다.
 *
 * jsdom은 `:where([data-theme='dark'])`를 실제로 매칭해 :root의 커스텀 프로퍼티를
 * 테마별로 다시 계산한다(실측). color-mix의 합성 결과와 달리 이건 확인할 수 있다 —
 * 값을 그대로 돌려주는 것뿐이지 색을 합성할 필요가 없기 때문이다.
 */
describe('surface shadow tokens (semantic.css)', () => {
  // jsdom은 `0 0 #0000`을 `0 0#0000`으로, `rgb(… / 0.06)`을 `rgb(…/0.06)`으로 되돌려준다.
  // 공백은 이 계약의 일부가 아니므로 양쪽에서 지우고 비교한다.
  const squash = (value: string) => value.replace(/\s+/g, '')
  const token = (name: string) =>
    squash(getComputedStyle(document.documentElement).getPropertyValue(name))

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme')
  })

  /*
   * 이 사이클의 핵심 제약 — 공개된 --uikit-shadow-sm/md의 **정의는 그대로다.**
   * Foundation 문서가 이 토큰들을 노출하고 소비자가 직접 읽을 수 있어서, Card의
   * elevated를 색조 층으로 갈아끼우면서 토큰 쪽을 "정리"하면 소비자 동작이 조용히
   * 바뀐다. 읽는 쪽만 바꿨다는 것을 여기서 못박는다.
   */
  it('leaves the public greyscale shadow tokens untouched', () => {
    expect(token('--uikit-shadow-sm')).toBe(squash('0 1px 2px rgb(0 0 0 / 0.05)'))
    expect(token('--uikit-shadow-md')).toBe(
      squash('0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'),
    )
  })

  /*
   * 라이트에서는 드롭 섀도만 켜지고 림이 꺼진다. 림의 `0 0 #0000`은 죽은 값이 아니라
   * **의도된 no-op**이다 — 이게 있어야 컴포넌트가 테마별 규칙 없이 box-shadow 선언
   * 하나만 갖는다. 지우면 다크에서 윗림이 사라진다. 드롭은 두 테마 모두 살아 있고,
   * 림만 테마로 갈린다.
   */
  it('turns the drop shadow on and the rim off in light', () => {
    expect(token('--uikit-shadow-tint-mix')).toBe('30%')
    expect(token('--uikit-shadow-strength-sm')).toBe('7%')
    expect(token('--uikit-shadow-strength-md')).toBe('14%')
    expect(token('--uikit-shadow-rim')).toBe(squash('0 0 #0000'))
  })

  /*
   * 기하 토큰은 **var()를 하나도 담지 않아야 한다.** 색까지 토큰에 넣으면(예:
   * `0 1px 2px var(--…-composed)`) :root에서 치환이 끝나 버리는데 :root에는 그 색
   * 프로퍼티가 없으므로 토큰이 guaranteed-invalid가 되고, 이걸 참조하는 box-shadow
   * 선언 전체가 버려져 그림자가 통째로 사라진다(headless Chromium 실측). 값 전체를
   * 단언해 두면 누가 색을 끌어들이는 순간 아래 세 줄에서 걸린다.
   *
   * `not.toContain('var(')` 루프를 따로 두지 않는다 — 위 세 등식이 먼저 걸리므로
   * 도달하지 못하고(전체 리뷰가 격리해서 확인), jsdom이 커스텀 프로퍼티 안의 var()를
   * 치환하지 않는 덕에만 성립하는 검사라 실제 브라우저에서는 오염된 토큰이 빈 문자열로
   * 계산돼 공허하게 통과한다.
   *
   * 값 자체는 --uikit-shadow-sm/md의 기하와 같다 — 기존 소비자에게 변화가 없어야 하므로
   * 이 대응이 유지돼야 한다. md는 두 층이 한 벌이고 번호가 순서다.
   */
  it('keeps the geometry tokens free of var() and aligned with the greyscale tokens', () => {
    expect(token('--uikit-shadow-geometry-sm')).toBe(squash('0 1px 2px'))
    expect(token('--uikit-shadow-geometry-md-1')).toBe(squash('0 4px 6px -1px'))
    expect(token('--uikit-shadow-geometry-md-2')).toBe(squash('0 2px 4px -2px'))
  })

  /*
   * 다크는 드롭과 림을 **둘 다** 켠다. 한때 강도가 `0%`(드롭 끔)였는데, 그 근거였던
   * "검정 그림자 휘도차의 천장 0.88%"는 절대 휘도차라는 틀린 지표였다 — 명암비로
   * 재면 다크 드롭 1.107:1이 라이트 드롭 1.114:1과 사실상 같고, 실제 브라우저에서
   * 0%짜리 다크는 아래쪽 그림자 없이 윗선만 보였다. 누가 옛 근거를 읽고 0%로
   * 되돌리면 여기서 걸린다(근거는 semantic.css 정의부 주석).
   *
   * tint-mix만 라이트(30%)와 갈려 `0%`다. 다크 스킴 색은 밝은 쪽으로 뒤집히므로
   * (Alert warning의 solid-bg = warning-400) 섞으면 그림자가 페이지보다 밝아져
   * 글로우가 된다. `0%`는 틴트를 통째로 버려 순수 검정을 만드는 **장치**다.
   */
  it('turns on both the drop shadow and the rim in dark, with the tint discarded', () => {
    document.documentElement.setAttribute('data-theme', 'dark')
    expect(token('--uikit-shadow-tint-mix')).toBe('0%')
    expect(token('--uikit-shadow-strength-sm')).toBe('50%')
    expect(token('--uikit-shadow-strength-md')).toBe('70%')
    expect(token('--uikit-shadow-rim')).toBe(squash('inset 0 1px 0 rgb(255 255 255 / 0.06)'))
  })

  /*
   * 다크의 강도가 라이트보다 **커야** 한다는 방향 자체를 못박는다. 위 등식은 값이
   * 바뀌면 걸리지만 "왜 그 값이어야 하는지"의 방향은 담지 못한다 — 누가 다크를
   * 라이트와 같은 7%/14%로 "통일"하면 위 테스트만 고치고 지나갈 수 있는데, 그러면
   * 명암비가 1.011:1로 떨어져 사실상 0%였던 상태로 되돌아간다. 다크 페이지는 이미
   * 거의 검정이라 같은 명암비를 내려면 훨씬 큰 알파가 필요하다.
   *
   * md > sm 서열도 함께 본다. 다크의 sm→md 단차는 명암비 0.063으로 라이트(0.420)의
   * 약 1/7이지만, 뒤집히거나 같아지면 elevated가 더 이상 가장 떠 있지 않게 된다.
   */
  it('keeps the dark drop strengths well above the light ones and md above sm', () => {
    const pct = (name: string) => {
      const raw = token(name)
      expect(raw, name).toMatch(/^\d+(\.\d+)?%$/)
      return Number.parseFloat(raw)
    }
    const light = { sm: pct('--uikit-shadow-strength-sm'), md: pct('--uikit-shadow-strength-md') }

    document.documentElement.setAttribute('data-theme', 'dark')
    const dark = { sm: pct('--uikit-shadow-strength-sm'), md: pct('--uikit-shadow-strength-md') }

    expect(dark.sm).toBeGreaterThan(light.sm * 5)
    expect(dark.md).toBeGreaterThan(light.md * 4)
    expect(dark.md).toBeGreaterThan(dark.sm)
    // md는 두 층이라 겹치는 부분의 실효 알파가 1-(1-a)²다. 천장(α1.0 = 명암비 1.176:1)에
    // 닿지 않으면서 sm과 단차를 유지하는 범위 — 100%로 올리면 가장자리만 뭉친다.
    expect(1 - (1 - dark.md / 100) ** 2).toBeCloseTo(0.91, 5)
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
