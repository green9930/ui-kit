import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Alert } from './Alert'
import * as barrel from '../../index'
import { dropShadowLayer, shadowLayers } from '../../../test-utils/shadowLayers'
import '../../styles/tokens.css'

/*
 * Alert의 드롭 섀도 한 층 — 기하는 sm, 색은 자기 로컬 별칭이다. Card와 같은 헬퍼를 쓰되
 * 별칭 이름을 인자로 받으므로, Alert가 실수로 --uikit-card-shadow-color를 읽으면 여기서
 * 걸린다(같은 문자열이 아니다).
 */
const DROP_SM = dropShadowLayer(
  '--uikit-alert-shadow-color',
  'var(--uikit-shadow-geometry-sm)',
  'var(--uikit-shadow-strength-sm)',
)

/**
 * `var(--x)` 한 겹짜리 참조를 실제 캐스케이드 위에서 한 단계씩 풀어낸다. jsdom은 var()를
 * 리터럴 텍스트로 보존하지만 **커스텀 프로퍼티 자신은 캐스케이드/상속을 정상적으로
 * 계산한다**(실측: `[data-scheme='danger']` 엘리먼트에서
 * `getPropertyValue('--uikit-scheme-subtle-bg')`가 `var(--uikit-color-danger-50)`을
 * 돌려준다). 그래서 "이 엘리먼트가 실제로 어떤 팔레트 값에 도달하는가"를 슬롯 이름을
 * 손으로 적지 않고 따라갈 수 있다.
 */
function resolveVarChain(element: Element, value: string): string {
  const computed = getComputedStyle(element)
  let current = value
  // 팔레트 변수(--uikit-color-*-500 등)까지 내려가면 tokens.css의 :root 선언에서 실제
  // 색 문자열이 나온다. 무한 루프 방지용으로 깊이를 제한한다.
  for (let depth = 0; depth < 10; depth += 1) {
    const match = /^var\((--[\w-]+)\)$/.exec(current.trim())
    if (!match) return current.trim()
    const next = computed.getPropertyValue(match[1])
    if (!next) return current.trim()
    current = next
  }
  return current.trim()
}

describe('Alert', () => {
  afterEach(() => {
    document.querySelectorAll('style[data-test-consumer-style]').forEach((node) => node.remove())
  })

  it('renders a div with its children', () => {
    render(<Alert>내용</Alert>)
    expect(screen.getByText('내용').tagName).toBe('DIV')
  })

  it('defaults to subtle / primary', () => {
    render(<Alert data-testid="alert">내용</Alert>)
    const alert = screen.getByTestId('alert')
    expect(alert).toHaveAttribute('data-variant', 'subtle')
    expect(alert).toHaveAttribute('data-scheme', 'primary')
  })

  it('reflects variant and colorScheme in data attributes', () => {
    render(
      <Alert data-testid="alert" variant="solid" colorScheme="danger">
        내용
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(alert).toHaveAttribute('data-variant', 'solid')
    expect(alert).toHaveAttribute('data-scheme', 'danger')
  })

  /*
   * 스펙 §3-1이 못박은 유일한 계약 — 어느 variant가 어느 스킴 슬롯을 읽는가.
   * background-color / color / border-top-color는 전부 진짜 롱핸드라 jsdom이 var()
   * 텍스트를 그대로 보존하고 캐스케이드 승자도 반영한다(`border-color` 4방향 숏핸드는
   * 무너지므로 쓰지 않는다 — Card가 롱핸드로 펴서 없앤 우회다).
   */
  it('reads the Badge-identical scheme slot for each variant', () => {
    const cases = [
      {
        variant: 'subtle' as const,
        backgroundColor: 'var(--uikit-scheme-subtle-bg)',
        color: 'var(--uikit-scheme-subtle-fg)',
        borderTopColor: 'var(--uikit-scheme-outline-border)',
        expectBorder: false,
      },
      {
        variant: 'outline' as const,
        backgroundColor: 'rgba(0, 0, 0, 0)',
        color: 'var(--uikit-scheme-outline-fg)',
        borderTopColor: 'var(--uikit-scheme-outline-border)',
        expectBorder: true,
      },
      {
        variant: 'solid' as const,
        backgroundColor: 'var(--uikit-scheme-solid-bg)',
        color: 'var(--uikit-scheme-solid-fg)',
        borderTopColor: 'var(--uikit-scheme-outline-border)',
        expectBorder: false,
      },
    ]

    const { rerender } = render(<Alert data-testid="alert">매핑</Alert>)
    for (const { variant, backgroundColor, color, borderTopColor, expectBorder } of cases) {
      rerender(
        <Alert data-testid="alert" variant={variant}>
          매핑
        </Alert>,
      )
      const computed = getComputedStyle(screen.getByTestId('alert'))
      expect(computed.backgroundColor, variant).toBe(backgroundColor)
      expect(computed.color, variant).toBe(color)
      // outline만 테두리에 스킴 색을 넣는다. 나머지 둘은 기본 규칙의 transparent를
      // 그대로 물려받아야 한다 — 여기가 뒤집히면 solid에 스킴 색 테두리가 생긴다.
      if (expectBorder) {
        expect(computed.borderTopColor, variant).toBe(borderTopColor)
      } else {
        expect(computed.borderTopColor, variant).toBe('rgba(0, 0, 0, 0)')
      }
    }
  })

  /*
   * 위 테스트는 "어느 슬롯 이름을 읽는가"까지만 증명한다. 슬롯 이름이 맞아도 세 variant가
   * 실제로는 같은 값에 도달할 수 있고(예: 어느 스킴이 slot을 서로 alias했다면),
   * colorScheme을 바꿔도 아무것도 달라지지 않을 수 있다 — data-scheme이 배선되지 않았거나
   * 슬롯 이름을 잘못 적었으면 var()가 미정의로 떨어져 3개 스킴이 전부 같은 값이 된다.
   *
   * 그래서 variant × colorScheme 9칸을 전부 **팔레트 값까지 풀어서** 지문을 만들고,
   * 행(같은 variant, 다른 scheme)과 열(같은 scheme, 다른 variant)이 각각 서로 다른지 본다.
   */
  it('makes variant x colorScheme resolve to genuinely different values', () => {
    const variants = ['subtle', 'outline', 'solid'] as const
    const schemes = ['primary', 'danger', 'warning'] as const

    const { rerender } = render(<Alert data-testid="alert">지문</Alert>)
    const fingerprint: Record<string, string> = {}

    for (const variant of variants) {
      for (const scheme of schemes) {
        rerender(
          <Alert data-testid="alert" variant={variant} colorScheme={scheme}>
            지문
          </Alert>,
        )
        const alert = screen.getByTestId('alert')
        const computed = getComputedStyle(alert)
        const parts = [
          resolveVarChain(alert, computed.backgroundColor),
          resolveVarChain(alert, computed.color),
          resolveVarChain(alert, computed.borderTopColor),
        ]
        // 슬롯이 정의되지 않았으면 var() 텍스트가 그대로 남는다 — 그걸 지문에 넣으면
        // "달라 보이지만 전부 미정의"인 상태를 통과시키게 되므로 여기서 막는다.
        for (const part of parts) {
          expect(part, `${variant}/${scheme}: 풀리지 않은 참조가 남았다 — ${part}`).not.toMatch(
            /^var\(/,
          )
        }
        fingerprint[`${variant}/${scheme}`] = parts.join(' | ')
      }
    }

    // 행 — colorScheme이 실제로 값을 바꾼다
    for (const variant of variants) {
      const row = schemes.map((scheme) => fingerprint[`${variant}/${scheme}`])
      expect(new Set(row).size, `${variant}: 세 스킴이 같은 값으로 떨어진다`).toBe(schemes.length)
    }

    // 열 — variant가 실제로 다른 슬롯을 읽는다(같은 슬롯으로 흘러들지 않는다)
    for (const scheme of schemes) {
      const column = variants.map((variant) => fingerprint[`${variant}/${scheme}`])
      expect(new Set(column).size, `${scheme}: 세 variant가 같은 값으로 떨어진다`).toBe(
        variants.length,
      )
    }
  })

  /* ---- 배경색을 반영한 표면 그림자 (스펙 §2 / §4 / §5) ---- */

  /*
   * 스펙 §4가 Alert에 대해 내린 결정 — **세 variant 전부** 스킴 대표색 하나
   * (`--uikit-scheme-solid-bg`)에서 색조를 얻는다. variant마다 자기 면 색을 쓰는 Card와
   * 갈리는 지점이라 여기서 못박는다.
   *
   * "그냥 자기 배경을 쓰면 되지 않나"로 되돌리면(가장 그럴듯한 리팩터다) subtle이
   * --uikit-scheme-subtle-bg를, outline이 transparent를 읽게 되는데 — subtle의 배경은
   * warning-50처럼 아주 옅어 검정에 섞으면 무채색과 거의 구별되지 않고(색조폭 0.1),
   * 그러면 "배경이 warning인데 그림자는 무채색"이라는 이 층이 없애려던 문제가 그대로
   * 남는다. outline은 배경이 아예 투명이라 색조가 사라진다.
   *
   * 커스텀 프로퍼티 캐스케이드는 jsdom에서 정상 동작한다(표면 사이클에서 실측).
   */
  it('tints the shadow from the scheme identity colour for all three variants', () => {
    const { rerender } = render(<Alert data-testid="alert">색조</Alert>)
    for (const variant of ['subtle', 'outline', 'solid'] as const) {
      rerender(
        <Alert data-testid="alert" variant={variant}>
          색조
        </Alert>,
      )
      const computed = getComputedStyle(screen.getByTestId('alert'))
      expect(computed.getPropertyValue('--uikit-alert-shadow-tint'), variant).toBe(
        'var(--uikit-scheme-solid-bg)',
      )
    }
  })

  /*
   * 스펙 §2 — 드롭 섀도와 다크의 inset 림을 **한 선언**에 쉼표로 잇는다. 라이트의 림이
   * `0 0 #0000` no-op이라 @media도 테마별 규칙도 없다(드롭은 두 테마 모두 켜져 있고
   * 강도만 다르다). 그래서 "림 층이 있는가"는 다크의 윗림이 통째로 걸린 계약이고,
   * 라이트에서 무의미해 보이는 `var(--uikit-shadow-rim)`을 누가 지우면 여기서 걸린다.
   *
   * 강도는 세 variant 모두 sm이다(스펙 §5) — Alert에는 elevated에 해당하는 단계가 없다.
   * 어느 기하 토큰을 읽는지까지 단언해 md 기하로 조용히 갈아타는 것도 막는다.
   *
   * 토큰 값 자체(라이트 7% / 다크 50% 등)의 회귀는 Card.test.tsx의
   * `surface shadow tokens (semantic.css)` 블록이 전담한다 — 여기서 다시 만들지 않는다.
   *
   * 아래 틴트 테스트가 스킴별로 갈리는 색을 요구하지만, 그건 **라이트 기준**이다.
   * 다크는 --uikit-shadow-tint-mix가 0%라 스킴이 무엇이든 그림자가 순수 검정이 된다 —
   * 밝게 뒤집힌 다크 스킴 색(warning solid-bg = warning-400)이 섞이면 그림자가 페이지보다
   * 밝아져 글로우가 되기 때문이다. 틴트 토큰을 읽는다는 계약 자체는 두 테마 공통이다.
   */
  it('layers the theme rim and the tinted drop shadow into a single box-shadow', () => {
    const { rerender } = render(<Alert data-testid="alert">층</Alert>)
    for (const variant of ['subtle', 'outline', 'solid'] as const) {
      rerender(
        <Alert data-testid="alert" variant={variant}>
          층
        </Alert>,
      )
      const layers = shadowLayers(getComputedStyle(screen.getByTestId('alert')).boxShadow)
      expect(layers[0], variant).toBe('var(--uikit-shadow-rim)')
      expect(layers.slice(1), variant).toEqual([DROP_SM])
    }
  })

  /*
   * 위 두 테스트는 "어느 토큰 이름을 읽는가"까지만 증명한다. 이름이 맞아도 스킴을 바꿨을 때
   * 그림자 색조가 실제로 갈리지 않으면(예: 누가 틴트를 고정색으로 바꿔 놓으면) 이 층의
   * 목적 자체가 사라진다. 그래서 다섯 스킴에서 틴트를 **팔레트 값까지 풀어** 서로 다른지 본다.
   *
   * 여기까지가 jsdom이 확인해 줄 수 있는 전부다 — color-mix가 실제로 어떤 색으로 합성되는지는
   * jsdom이 풀지 못한다(var() 참조 문자열을 그대로 돌려준다). 스펙 §4의 측정표
   * (Alert primary `rgb(0 46 53)` 등)가 그 숫자들의 유일한 기록이고, 이 테스트가 잡아주지 않는다.
   */
  it('makes the shadow tint follow data-scheme down to a genuinely different colour', () => {
    const schemes = ['primary', 'secondary', 'danger', 'warning', 'success'] as const
    const { rerender } = render(<Alert data-testid="alert">스킴</Alert>)
    const resolved: string[] = []

    for (const scheme of schemes) {
      rerender(
        <Alert data-testid="alert" colorScheme={scheme}>
          스킴
        </Alert>,
      )
      const alert = screen.getByTestId('alert')
      const tint = resolveVarChain(
        alert,
        getComputedStyle(alert).getPropertyValue('--uikit-alert-shadow-tint'),
      )
      // 참조가 끝까지 풀리지 않으면 "달라 보이지만 전부 미정의"인 상태를 통과시키게 된다
      expect(tint, `${scheme}: 풀리지 않은 참조가 남았다 — ${tint}`).not.toMatch(/^var\(/)
      resolved.push(tint)
    }

    expect(new Set(resolved).size, `스킴별 그림자 색조가 겹친다 — ${resolved.join(', ')}`).toBe(
      schemes.length,
    )
  })

  /*
   * 그림자는 Alert라는 면 전체가 갖는 성질이다. 안쪽 슬롯에 따로 생기면 콜아웃이 여러 겹으로
   * 보인다. `--uikit-alert-shadow-tint`는 커스텀 프로퍼티라 자식에게 상속되지만 그것만으로는
   * 아무것도 그리지 않는다 — box-shadow 선언이 생겼는지만 본다. 선언이 하나도 없는 엘리먼트의
   * 계산값은 `none`이 아니라 빈 문자열이다(실측).
   */
  it('gives the inner icon, content and title slots no shadow of their own', () => {
    render(
      <Alert data-testid="alert" icon={<svg data-testid="icon" />} title="제목">
        본문
      </Alert>,
    )
    const title = screen.getByText('제목')
    const iconWrapper = screen.getByTestId('icon').parentElement as HTMLElement
    const content = title.parentElement as HTMLElement
    for (const [name, node] of [
      ['icon', iconWrapper],
      ['content', content],
      ['title', title],
    ] as const) {
      expect(getComputedStyle(node).boxShadow, name).toBe('')
    }
  })

  /*
   * 그림자는 `.alert` 본체에 있고 variant 규칙이 아니라 (0,1,0) 한 겹이다. 소비자가
   * `box-shadow: none`으로 끌 수 있어야 한다 — 컴포넌트가 새로 그리기 시작한 것이라
   * 되돌릴 길이 막히면 소비자가 갇힌다. 다른 오버라이드 테스트는 전부 variant 규칙을
   * 겨냥하므로 본체 선언은 여기가 유일한 확인 지점이다.
   */
  it('lets a consumer class turn the shadow off', () => {
    render(
      <Alert data-testid="alert" className="consumer-alert-shadow">
        그림자
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(shadowLayers(getComputedStyle(alert).boxShadow)).toHaveLength(2)

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-alert-shadow { box-shadow: none; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(alert).boxShadow).toBe('none')
  })

  // 스펙 §2-1과 같은 처방 — 세 variant 모두 투명 테두리를 깔고 색만 바꾼다.
  it('keeps the same border width across all three variants so the box never shifts', () => {
    const { rerender } = render(<Alert data-testid="alert">두께</Alert>)
    for (const variant of ['subtle', 'outline', 'solid'] as const) {
      rerender(
        <Alert data-testid="alert" variant={variant}>
          두께
        </Alert>,
      )
      const computed = getComputedStyle(screen.getByTestId('alert'))
      expect(computed.borderTopWidth, variant).toBe('var(--uikit-border-width-thin)')
      expect(computed.borderBottomWidth, variant).toBe('var(--uikit-border-width-thin)')
      expect(computed.borderTopStyle, variant).toBe('solid')
    }
  })

  /*
   * Task 1이 만든 치수 토큰을 실제로 읽는지. 리터럴을 넣거나 --uikit-card-*를 잘못 읽으면
   * 여기서 걸린다.
   *
   * 리뷰 1라운드 — `border-radius`와 `gap`도 **숏핸드다**. 전에는 그 둘을 숏핸드로 읽었는데,
   * 리뷰어가 probe로 증명했듯 숏핸드 읽기는 롱핸드 쪽 캐스케이드를 반영하지 못한다:
   * 소비자가 `border-top-left-radius: 99px`를 선언하면 그 모서리는 99px가 되는데도
   * `border-radius`는 여전히 `var(--uikit-alert-radius)`를 돌려준다. 그래서 CSS를 롱핸드로
   * 펴고 여기서도 롱핸드로 단언한다. 아래 "single corner / row-gap" 오버라이드 테스트가
   * 이 단언이 실제로 캐스케이드를 따라가는지 직접 확인한다.
   */
  it('reads the alert dimension tokens', () => {
    render(<Alert data-testid="alert">토큰</Alert>)
    const computed = getComputedStyle(screen.getByTestId('alert'))
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) {
      expect(computed[side]).toBe('var(--uikit-alert-padding)')
    }
    for (const corner of [
      'borderTopLeftRadius',
      'borderTopRightRadius',
      'borderBottomRightRadius',
      'borderBottomLeftRadius',
    ] as const) {
      expect(computed[corner], corner).toBe('var(--uikit-alert-radius)')
    }
    expect(computed.rowGap).toBe('var(--uikit-alert-gap)')
    expect(computed.columnGap).toBe('var(--uikit-alert-gap)')
    expect(computed.display).toBe('flex')
    expect(computed.alignItems).toBe('flex-start')
    // 본문이 여러 줄인 것이 기본 형태다 — Badge의 line-height-none과 반대 방향의 선택이라
    // 실수로 지워지면 콜아웃 본문이 붙어 읽힌다.
    expect(computed.lineHeight).toBe('var(--uikit-line-height-normal)')
    // padding이 폭에 더해지면 Alert가 부모 밖으로 삐져나간다
    expect(computed.boxSizing).toBe('border-box')
  })

  /*
   * 리뷰 1라운드가 요구한 확인 — 롱핸드로 편 두 속성이 실제로 캐스케이드를 따라가는지.
   * 숏핸드로 읽던 시절에는 이 두 케이스가 전부 초록불이었다(소비자 선언이 이겼는데도
   * `borderRadius`/`gap`은 내부 토큰 문자열을 그대로 돌려줬다).
   */
  it.each([
    {
      name: 'single corner',
      property: 'borderTopLeftRadius' as const,
      internal: 'var(--uikit-alert-radius)',
      consumerCss: 'border-top-left-radius: 99px',
      expected: '99px',
    },
    {
      name: 'row-gap',
      property: 'rowGap' as const,
      internal: 'var(--uikit-alert-gap)',
      consumerCss: 'row-gap: 88px',
      expected: '88px',
    },
  ])('reflects a consumer $name override in what it asserts', ({
    property,
    internal,
    consumerCss,
    expected,
  }) => {
    render(
      <Alert data-testid="alert" className="consumer-alert-longhand">
        롱핸드
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(getComputedStyle(alert)[property]).toBe(internal)

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-alert-longhand { ${consumerCss}; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(alert)[property]).toBe(expected)
  })

  /*
   * 아이콘 래퍼와 본문 래퍼의 flex 배분. `flex` 자체가 숏핸드라 CSS도 테스트도 세 롱핸드로
   * 편다. 아이콘이 줄어들면(flex-shrink가 0이 아니면) 긴 본문 옆에서 찌그러지고, 본문이
   * 자라지 않으면(flex-grow가 0이면) Alert 오른쪽이 비고, min-width가 auto로 남으면
   * 줄바꿈 불가능한 긴 URL 한 덩이가 Alert 밖으로 삐져나간다.
   */
  it('splits the flex allocation between the icon and the content wrapper', () => {
    render(
      <Alert data-testid="alert" icon={<svg data-testid="icon" />} title="제목">
        본문
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    const iconWrapper = screen.getByTestId('icon').parentElement as HTMLElement
    const content = screen.getByText('제목').parentElement as HTMLElement
    expect(alert).toContainElement(iconWrapper)
    expect(alert).toContainElement(content)

    const icon = getComputedStyle(iconWrapper)
    expect(icon.display).toBe('flex')
    expect(icon.flexGrow).toBe('0')
    expect(icon.flexShrink).toBe('0')
    expect(icon.flexBasis).toBe('auto')

    const body = getComputedStyle(content)
    expect(body.flexGrow).toBe('1')
    expect(body.flexShrink).toBe('1')
    expect(body.flexBasis).toBe('auto')
    // 선언이 있으면 jsdom이 '0px'로 정규화한다. 선언이 아예 없을 때의 초기값은 '0'이라
    // (Card의 padding 테스트가 쓰는 성질) 이 단언은 "선언이 있고 이겼다"까지 구분한다.
    expect(body.minWidth).toBe('0px')
  })

  /* ---- announce → role (스펙 §3-2) ---- */

  it('renders no role at all when announce is omitted', () => {
    render(<Alert data-testid="alert">정적 콜아웃</Alert>)
    const alert = screen.getByTestId('alert')
    expect(alert).not.toHaveAttribute('role')
    // 라이브 리전으로도, 어떤 role로도 잡히지 않는다
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('renders role="status" for announce="polite"', () => {
    render(<Alert announce="polite">저장했습니다</Alert>)
    expect(screen.getByRole('status')).toHaveTextContent('저장했습니다')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('renders role="alert" for announce="assertive"', () => {
    render(<Alert announce="assertive">제출에 실패했습니다</Alert>)
    expect(screen.getByRole('alert')).toHaveTextContent('제출에 실패했습니다')
    expect(screen.queryByRole('status')).toBeNull()
  })

  /*
   * 스펙 §3-2의 핵심 — 색은 시각적 강조고 라이브 리전은 시점의 문제라 축이 다르다.
   * `colorScheme="danger"`가 자동으로 role="alert"이 되면 페이지에 상시로 놓인 경고
   * 문구가 페이지가 열릴 때마다 스크린리더를 끊는다.
   */
  it.each(['danger', 'warning', 'success', 'primary', 'secondary'] as const)(
    'does not let colorScheme=%s create a live region on its own',
    (colorScheme) => {
      render(
        <Alert data-testid="alert" colorScheme={colorScheme}>
          색만 바뀐다
        </Alert>,
      )
      expect(screen.getByTestId('alert')).not.toHaveAttribute('role')
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.queryByRole('status')).toBeNull()
    },
  )

  it('keeps announce and colorScheme independent', () => {
    render(
      <Alert data-testid="alert" colorScheme="success" announce="assertive">
        성공했지만 즉시 알린다
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(alert).toHaveAttribute('role', 'alert')
    expect(alert).toHaveAttribute('data-scheme', 'success')
  })

  /* ---- title / icon 슬롯 (스펙 §3-4) ---- */

  it('renders title in a div, never a heading', () => {
    render(<Alert title="확인하세요">본문</Alert>)
    const title = screen.getByText('확인하세요')
    expect(title.tagName).toBe('DIV')
    // <h*>도, role=heading도 아니다 — Alert는 소비자 문서의 heading 레벨을 알 수 없다
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('gives the title its own weight', () => {
    render(<Alert title="제목">본문</Alert>)
    expect(getComputedStyle(screen.getByText('제목')).fontWeight).toBe(
      'var(--uikit-font-weight-semibold)',
    )
  })

  /*
   * title↔본문 간격은 `.title { margin-bottom }`이 아니라 본문 래퍼의 flex gap이다.
   * margin이면 title만 있고 본문이 없을 때 여백이 그대로 남는데, 그걸 끄려던
   * `:where(:not(:last-child))`는 본문이 텍스트 노드일 때 `.title`이 여전히 마지막
   * *엘리먼트* 자식이라 무력해진다(실측으로 확인하고 갈아엎었다). gap은 슬롯이 하나뿐일
   * 때 자동으로 0이 된다.
   */
  it('spaces title and body with a gap on the content wrapper, not a title margin', () => {
    render(<Alert title="제목">본문</Alert>)
    const title = screen.getByText('제목')
    expect(getComputedStyle(title).marginBottom).toBe('0')

    const content = title.parentElement as HTMLElement
    const computed = getComputedStyle(content)
    expect(computed.display).toBe('flex')
    expect(computed.flexDirection).toBe('column')
    // `gap`은 숏핸드라 롱핸드로 읽는다 — 위 "reads the alert dimension tokens"의 주석 참고
    expect(computed.rowGap).toBe('var(--uikit-space-1)')
    expect(computed.columnGap).toBe('var(--uikit-space-1)')
  })

  it('places the icon node as given, ahead of the content', () => {
    render(
      <Alert data-testid="alert" icon={<svg data-testid="icon" />} title="제목">
        본문
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    const icon = screen.getByTestId('icon')
    expect(alert).toContainElement(icon)
    // 소비자가 넘긴 노드를 그대로 놓는다 — svg가 클론되거나 감싸여 사라지지 않는다
    expect(icon.tagName.toLowerCase()).toBe('svg')
    // 아이콘 래퍼가 본문 래퍼보다 앞에 온다
    expect(alert.firstElementChild).toContainElement(icon)
    expect(alert.firstElementChild).not.toContainElement(screen.getByText('본문'))
  })

  /*
   * 브리프가 명시적으로 요구한 확인 — icon이나 title이 없을 때 빈 래퍼가 남으면 루트의
   * flex gap이 그만큼 벌어져 왼쪽에 정체불명의 여백이 생긴다. 렌더된 엘리먼트 개수로
   * 직접 센다(셀렉터를 손으로 다시 적지 않는다).
   */
  it.each([
    { name: 'icon과 title 모두 없음', props: {}, children: '본문만', rootChildren: 1 },
    {
      name: 'icon만 있음',
      props: { icon: <svg data-testid="icon" /> },
      children: '본문',
      rootChildren: 2,
    },
    { name: 'title만 있음', props: { title: '제목' }, children: '본문', rootChildren: 1 },
    {
      name: 'icon={false} (조건부 렌더의 흔한 형태)',
      props: { icon: false },
      children: '본문',
      rootChildren: 1,
    },
    {
      name: 'title={false}',
      props: { title: false },
      children: '본문',
      rootChildren: 1,
    },
  ])('leaves no empty wrapper when $name', ({ props, children, rootChildren }) => {
    render(
      <Alert data-testid="alert" {...props}>
        {children}
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(alert.children).toHaveLength(rootChildren)
    for (const child of Array.from(alert.children)) {
      // 빈 래퍼가 하나도 없다 — gap을 벌릴 수 있는 것은 내용이 있는 엘리먼트뿐이다
      expect(child.childNodes.length).toBeGreaterThan(0)
    }
  })

  // 아무것도 넘기지 않으면 본문 래퍼조차 만들지 않는다 — 자식이 하나도 없으니
  // gap이 벌어질 자리 자체가 없다.
  it('renders no wrapper at all when there is neither title nor children', () => {
    render(<Alert data-testid="alert" />)
    expect(screen.getByTestId('alert').children).toHaveLength(0)
  })

  /*
   * Layer 2(className) 회귀 테스트 — `.alert[data-variant='x']`처럼 컴파운드로 남으면
   * (0,2,0)이라 소비자의 단일 class가 항상 진다. variant 세 개가 각자 실제로 선언하는
   * 속성으로 셋 다 확인한다.
   */
  it.each([
    {
      variant: 'subtle' as const,
      property: 'backgroundColor' as const,
      internal: 'var(--uikit-scheme-subtle-bg)',
      consumerCss: 'background-color: rgb(1, 2, 3)',
    },
    {
      variant: 'outline' as const,
      property: 'borderTopColor' as const,
      internal: 'var(--uikit-scheme-outline-border)',
      consumerCss: 'border-top-color: rgb(1, 2, 3)',
    },
    {
      variant: 'solid' as const,
      property: 'color' as const,
      internal: 'var(--uikit-scheme-solid-fg)',
      consumerCss: 'color: rgb(1, 2, 3)',
    },
  ])(
    'lets a consumer class win over the internal $variant variant rule',
    ({ variant, property, internal, consumerCss }) => {
      render(
        <Alert data-testid="alert" variant={variant} className="consumer-alert-override">
          덮어쓰기
        </Alert>,
      )
      const alert = screen.getByTestId('alert')
      expect(getComputedStyle(alert)[property]).toBe(internal)

      const consumerStyle = document.createElement('style')
      consumerStyle.setAttribute('data-test-consumer-style', '')
      consumerStyle.textContent = `.consumer-alert-override { ${consumerCss}; }`
      document.head.appendChild(consumerStyle)

      expect(getComputedStyle(alert)[property]).not.toBe(internal)
      expect(getComputedStyle(alert)[property]).toContain('rgb(1, 2, 3)')
    },
  )

  // 하위 슬롯 규칙도 (0,1,0)이라 소비자 class 하나로 덮인다.
  it('lets a consumer class win over the title rule', () => {
    render(<Alert title="제목">본문</Alert>)
    // Alert는 title 엘리먼트에 className을 꽂는 prop을 열지 않으므로, 소비자가 실제로
    // 쓰는 경로(자기 스코프의 자손 셀렉터)를 흉내내 렌더된 엘리먼트에 class를 직접
    // 붙이고 내부 규칙과 겨루게 한다. 셀렉터를 손으로 다시 적지는 않는다.
    const titleEl = screen.getByText('제목')
    titleEl.classList.add('consumer-title-weight')
    expect(getComputedStyle(titleEl).fontWeight).toBe('var(--uikit-font-weight-semibold)')

    const consumerStyle = document.createElement('style')
    consumerStyle.setAttribute('data-test-consumer-style', '')
    consumerStyle.textContent = `.consumer-title-weight { font-weight: 123; }`
    document.head.appendChild(consumerStyle)

    expect(getComputedStyle(titleEl).fontWeight).toBe('123')
  })

  it('passes native props through and lets an explicit role win over announce', () => {
    render(
      <Alert data-testid="alert" announce="polite" role="note" aria-label="공지">
        본문
      </Alert>,
    )
    const alert = screen.getByTestId('alert')
    expect(alert).toHaveAttribute('role', 'note')
    expect(alert).toHaveAttribute('aria-label', '공지')
  })

  it('forwards ref to the div element', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Alert ref={ref}>내용</Alert>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('merges className after its own classes', () => {
    render(<Alert data-testid="alert" className="extra">내용</Alert>)
    expect(screen.getByTestId('alert').className).toMatch(/\bextra$/)
  })
})

/*
 * Tier 2에서 컴포넌트 7개가 구현·테스트·리뷰를 다 통과하고도 src/index.ts에 없어
 * 소비자에게 전혀 도달하지 못한 적이 있다(스펙 §6). 이 파일의 다른 테스트는 전부 상대
 * 경로로 import하기 때문에 그 상태를 절대 잡아내지 못한다.
 */
describe('barrel (src/index.ts)', () => {
  it('exports Alert', () => {
    expect(barrel, 'Alert가 배럴에 없다').toHaveProperty('Alert')
  })

  it('renders an Alert composed only from the barrel export', () => {
    render(
      <barrel.Alert data-testid="alert" variant="outline" colorScheme="danger" announce="assertive" title="실패">
        다시 시도하세요
      </barrel.Alert>,
    )
    const alert = screen.getByRole('alert')
    expect(alert).toHaveAttribute('data-variant', 'outline')
    expect(alert).toHaveAttribute('data-scheme', 'danger')
    expect(alert).toHaveTextContent('실패')
    expect(alert).toHaveTextContent('다시 시도하세요')
  })
})
