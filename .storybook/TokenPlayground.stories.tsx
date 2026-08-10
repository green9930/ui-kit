import { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../src/components/Button'
import { Icon } from '../src/components/Icon'
import { Checkbox } from '../src/components/Checkbox'
import { Switch } from '../src/components/Switch'
import { Badge } from '../src/components/Badge'
import { Avatar } from '../src/components/Avatar'
import { Spinner } from '../src/components/Spinner'
import { ProgressBar } from '../src/components/ProgressBar'
import { Skeleton } from '../src/components/Skeleton'
import {
  applyOverrides,
  clearOverrides,
  readOverrides,
  type TokenOverrides,
} from './tokenControl'

const StarSvg = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path
      d="M12 3l2.6 5.9 6.4.6-4.9 4.3 1.5 6.3L12 16.9 6.4 20.1l1.5-6.3-4.9-4.3 6.4-.6z"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/**
 * 이 배치가 채우는 치수 토큰 목록. Task 1에서는 "미리보기 대상 컴포넌트가 없다"는
 * 이유로 비워 뒀는데(§ 위 SEMANTIC_COLORS 주석 참고) 이제 25개가 다 있으므로
 * md 스텝 하나씩만 조절 가능하게 열어둔다 — sm/lg까지 전부 슬라이더로 노출하면
 * 한 컴포넌트당 3개씩 늘어나 플레이그라운드가 통제 불능이 되므로, 세 스텝의
 * 상대적 비율을 보려면 각 컴포넌트의 Storybook Sizes 스토리를 보는 편이 낫다.
 */
const DIMENSION_TOKENS = [
  { token: '--uikit-icon-size-md', label: 'icon-size-md', min: 8, max: 32, fallback: 16 },
  { token: '--uikit-checkbox-size-md', label: 'checkbox-size-md', min: 10, max: 32, fallback: 16 },
  { token: '--uikit-switch-width-md', label: 'switch-width-md', min: 20, max: 64, fallback: 30 },
  { token: '--uikit-switch-height-md', label: 'switch-height-md', min: 12, max: 36, fallback: 16 },
  { token: '--uikit-badge-height-md', label: 'badge-height-md', min: 14, max: 36, fallback: 22 },
  { token: '--uikit-avatar-size-md', label: 'avatar-size-md', min: 20, max: 96, fallback: 40 },
  { token: '--uikit-spinner-size-md', label: 'spinner-size-md', min: 10, max: 32, fallback: 16 },
  { token: '--uikit-spinner-border', label: 'spinner-border', min: 1, max: 6, fallback: 2 },
  { token: '--uikit-progress-height-md', label: 'progress-height-md', min: 2, max: 16, fallback: 6 },
  // 포커스 표시 토큰(최종 리뷰 I1). width는 일곱 컴포넌트의 outline-width,
  // spread는 Input/Textarea 링의 확산 거리라 값을 따로 갖는다.
  { token: '--uikit-focus-ring-width', label: 'focus-ring-width', min: 1, max: 8, fallback: 2 },
  { token: '--uikit-focus-ring-spread', label: 'focus-ring-spread', min: 0, max: 12, fallback: 3 },
  /*
   * 단위가 %인 유일한 항목이라 unit을 명시한다. px로 쓰면 color-mix가 계산값
   * 시점에 무효가 되어 box-shadow 선언 전체가 조용히 버려지고 링이 사라진다 —
   * 이 토큰이 `-alpha`에서 `-mix`로 이름을 바꾼 것과 같은 이유(최종 리뷰 I1)라,
   * 플레이그라운드가 그 함정을 재현하지 않도록 여기서 단위를 갈라둔다.
   */
  {
    token: '--uikit-focus-ring-mix',
    label: 'focus-ring-mix',
    min: 0,
    max: 100,
    fallback: 25,
    unit: '%',
  },
] as const

const FONT_OPTIONS = [
  { label: '기본 (시스템)', value: '' },
  { label: 'Pretendard', value: "'Pretendard Variable', Pretendard, sans-serif" },
  { label: 'Georgia (세리프)', value: "Georgia, 'Times New Roman', serif" },
  { label: 'Monospace', value: "'SF Mono', Menlo, monospace" },
]

/**
 * 스킴마다 solid 배경으로 쓰는 팔레트 스텝이 다르다. 흰 글자로 4.5:1을 넘기는 지점이
 * 색조별로 다르기 때문으로, warning은 500, success는 700, 나머지는 600을 쓴다.
 * 그래서 여기서도 각 스킴이 실제로 쓰는 스텝을 노출한다 — 전부 600으로 통일하면
 * warning과 success 버튼은 색을 바꿔도 아무 반응이 없다.
 */
const SCHEME_COLORS = [
  { scheme: 'primary', token: '--uikit-color-primary-600', fallback: '#2563eb' },
  { scheme: 'secondary', token: '--uikit-color-secondary-600', fallback: '#7c3aed' },
  { scheme: 'danger', token: '--uikit-color-danger-600', fallback: '#dc2626' },
  { scheme: 'warning', token: '--uikit-color-warning-500', fallback: '#f59e0b' },
  { scheme: 'success', token: '--uikit-color-success-700', fallback: '#15803d' },
] as const

/*
 * Task 1에서 추가한 시맨틱 별칭. 컴포넌트가 아직 없어 스와치로만 미리보던 상태였는데
 * (Input/Textarea/ErrorMessage/Skeleton이 뒤이은 태스크에서 만들어졌다), 이제는 다
 * 있으므로 실제 컴포넌트가 이 값을 바로 반영하는 걸 아래 "즉시 반영되는 컴포넌트"
 * 섹션에서 확인할 수 있다. 스와치는 색 자체를 한눈에 비교하려고 그대로 남긴다.
 */
const SEMANTIC_COLORS = [
  { label: 'focus-ring', token: '--uikit-color-focus-ring', fallback: '#009ab1' },
  { label: 'input-bg', token: '--uikit-color-input-bg', fallback: '#ffffff' },
  { label: 'skeleton', token: '--uikit-color-skeleton', fallback: '#e2e8f0' },
  { label: 'skeleton-shine', token: '--uikit-color-skeleton-shine', fallback: '#f1f5f9' },
  { label: 'danger-fg', token: '--uikit-color-danger-fg', fallback: '#b91c1c' },
  { label: 'danger-border', token: '--uikit-color-danger-border', fallback: '#ef4444' },
  { label: 'danger-ring', token: '--uikit-color-danger-ring', fallback: '#ef4444' },
] as const

function TokenPlayground() {
  const [overrides, setOverrides] = useState<TokenOverrides>(() => readOverrides())

  useEffect(() => {
    applyOverrides(overrides)
  }, [overrides])

  const set = (name: string, value: string) =>
    setOverrides((prev) => ({ ...prev, [name]: value }))

  const reset = () => {
    clearOverrides()
    setOverrides({})
  }

  const row = {
    display: 'grid',
    gridTemplateColumns: '180px 1fr',
    gap: 12,
    alignItems: 'center',
    marginBottom: 12,
  } as const

  return (
    <div style={{ display: 'grid', gap: 32, maxWidth: 720 }}>
      <section>
        <h3 style={{ marginTop: 0 }}>토큰 조절</h3>

        {SCHEME_COLORS.map(({ scheme, token, fallback }) => (
          <div style={row} key={scheme}>
            <label htmlFor={`tp-${scheme}`}>{token.replace('--uikit-color-', '')}</label>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                id={`tp-${scheme}`}
                type="color"
                value={overrides[token] || fallback}
                onChange={(e) => set(token, e.target.value)}
              />
              <span style={{ color: 'var(--uikit-color-fg-muted)', fontSize: 13 }}>
                {scheme}
              </span>
            </span>
          </div>
        ))}

        <h4>시맨틱 토큰 (Tier 1)</h4>
        {SEMANTIC_COLORS.map(({ label, token, fallback }) => (
          <div style={row} key={token}>
            <label htmlFor={`tp-${label}`}>{label}</label>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                id={`tp-${label}`}
                type="color"
                value={overrides[token] || fallback}
                onChange={(e) => set(token, e.target.value)}
              />
              <span
                aria-hidden
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 4,
                  border: '1px solid var(--uikit-color-border)',
                  background: `var(${token})`,
                }}
              />
            </span>
          </div>
        ))}

        <h4>치수 토큰 (Tier 1)</h4>
        {DIMENSION_TOKENS.map((entry) => {
          const { token, label, min, max, fallback } = entry
          const unit = 'unit' in entry ? entry.unit : 'px'
          return (
            <div style={row} key={token}>
              <label htmlFor={`tp-${label}`}>{label}</label>
              <span>
                <input
                  id={`tp-${label}`}
                  type="range"
                  min={min}
                  max={max}
                  value={Number.parseInt(overrides[token] ?? `${fallback}`, 10)}
                  onChange={(e) => set(token, `${e.target.value}${unit}`)}
                />{' '}
                {overrides[token] ?? `${fallback}${unit}`}
              </span>
            </div>
          )
        })}

        <div style={row}>
          <label htmlFor="tp-radius">radius-md</label>
          <span>
            <input
              id="tp-radius"
              type="range"
              min={0}
              max={24}
              value={Number.parseInt(overrides['--uikit-radius-md'] ?? '6', 10)}
              onChange={(e) => set('--uikit-radius-md', `${e.target.value}px`)}
            />{' '}
            {overrides['--uikit-radius-md'] ?? '6px'}
          </span>
        </div>

        {/*
          토큰은 rem으로 쓰여 있는데(2.25rem = 36px) 이 슬라이더는 px을 쓴다 — 한 번
          움직이면 rem이 px로 바뀌어 루트 폰트 크기를 따라가는 성질이 사라진다. 값만
          최신으로 맞추고(40 → 36, 최종 리뷰 I3) 단위 불일치 자체는 그대로 둔다:
          플레이그라운드는 "지금 이 값이면 어떻게 보이나"를 보는 도구이고, 되돌리기
          버튼이 언제든 원래 rem 선언으로 복구한다.
        */}
        <div style={row}>
          <label htmlFor="tp-height">control-height-md</label>
          <span>
            <input
              id="tp-height"
              type="range"
              min={28}
              max={64}
              value={Number.parseInt(overrides['--uikit-control-height-md'] ?? '36', 10)}
              onChange={(e) => set('--uikit-control-height-md', `${e.target.value}px`)}
            />{' '}
            {overrides['--uikit-control-height-md'] ?? '36px'}
          </span>
        </div>

        <div style={row}>
          <label htmlFor="tp-font">font-family</label>
          <select
            id="tp-font"
            value={overrides['--uikit-font-family'] ?? ''}
            onChange={(e) => set('--uikit-font-family', e.target.value)}
          >
            {FONT_OPTIONS.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" onClick={reset}>
          전부 되돌리기
        </button>
      </section>

      <section>
        <h3>즉시 반영되는 컴포넌트</h3>
        <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
          {(['solid', 'outline', 'ghost'] as const).map((variant) => (
            <div key={variant} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {SCHEME_COLORS.map(({ scheme }) => (
                <Button key={scheme} variant={variant} colorScheme={scheme}>
                  {scheme}
                </Button>
              ))}
            </div>
          ))}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
        </div>
        <p style={{ color: 'var(--uikit-color-fg-muted)', fontSize: 14 }}>
          여기서 바꾼 값은 다른 모든 스토리에도 그대로 적용됩니다. Primitives/Action/Button으로
          이동해 확인해 보세요.
        </p>
      </section>

      <section>
        {/* 위 "치수 토큰" 슬라이더가 md 스텝만 조절하므로, 미리보기도 md 스텝인
            컴포넌트만 모은다 — sm/lg는 이 슬라이더로 바뀌지 않아 나란히 두면
            "왜 저건 안 바뀌지"라는 혼란만 준다. */}
        <h3>치수 토큰이 반영되는 컴포넌트 (md)</h3>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <Icon size="md">
            <StarSvg />
          </Icon>
          <Checkbox size="md" defaultChecked aria-label="checkbox-size 미리보기" />
          <Switch size="md" defaultChecked aria-label="switch 미리보기" />
          <Badge size="md">badge-height</Badge>
          <Avatar size="md" name="유아이" />
          <Spinner size="md" />
          <div style={{ width: 160 }}>
            <ProgressBar size="md" value={60} aria-label="progress-height 미리보기" />
          </div>
          <div style={{ width: 120 }}>
            <Skeleton variant="text" />
          </div>
        </div>
        <p style={{ color: 'var(--uikit-color-fg-muted)', fontSize: 14 }}>
          skeleton은 색(skeleton, skeleton-shine)만 위에서 조절할 수 있다 — 치수는
          `--uikit-skeleton-size-*`/`--uikit-skeleton-duration`이지만 슬라이더 목록에는
          올리지 않았다. 시머 지속 시간을 조절해도 눈으로 차이를 확인하려면 몇 초를
          지켜봐야 해서, 다른 토큰처럼 "즉시 반영"으로 보여주는 이 섹션의 취지와
          맞지 않기 때문이다.
        </p>
      </section>
    </div>
  )
}

const meta = {
  title: 'Foundation/Token Playground',
  component: TokenPlayground,
} satisfies Meta<typeof TokenPlayground>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
