import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert } from './Alert'

/** 라이브러리는 아이콘 세트를 배포하지 않는다(스펙 §3-4) — 스토리에서만 쓰는 예시 노드다 */
const InfoGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 7v4.5M8 4.5v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

const meta = {
  title: 'Surface/Alert',
  component: Alert,
  tags: ['autodocs'],
  argTypes: {
    variant: { control: 'inline-radio', options: ['subtle', 'outline', 'solid'] },
    colorScheme: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger', 'warning', 'success'],
    },
    announce: { control: 'inline-radio', options: [undefined, 'polite', 'assertive'] },
  },
  args: {
    variant: 'subtle',
    colorScheme: 'primary',
    title: '결제 수단을 확인하세요',
    children: '등록된 카드가 이번 달 말에 만료됩니다.',
  },
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--uikit-color-bg)', padding: 24, maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/**
 * Badge·Tag와 **같은 축이고 같은 어휘다**(스펙 §3-1) — 읽는 스킴 슬롯까지 완전히 같다.
 * Card가 같은 이름을 거부한 것(§2-1)과 모순이 아니다: 거기서는 이름이 같아도 의미가
 * 달랐고("떠 있는 정도"), 여기서는 의미까지 같다("색 농도").
 */
export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['subtle', 'outline', 'solid'] as const).map((variant) => (
        <Alert key={variant} {...args} variant={variant} title={variant}>
          세 variant 모두 투명 테두리를 깔고 색만 바꿔 박스 크기가 흔들리지 않는다.
        </Alert>
      ))}
    </div>
  ),
}

/** 새 색 토큰은 하나도 만들지 않았다 — 기존 `--uikit-scheme-*` 슬롯을 그대로 읽는다 */
export const ColorSchemes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      {(['primary', 'secondary', 'danger', 'warning', 'success'] as const).map((scheme) => (
        <Alert key={scheme} {...args} colorScheme={scheme} title={scheme}>
          기본값은 `primary`다 — 정보성 알림. 별도의 `info` 스킴은 만들지 않는다.
        </Alert>
      ))}
    </div>
  ),
}

/**
 * **`announce`를 지정하지 않으면 role이 아예 붙지 않는다**(스펙 §3-2). `role="alert"`은
 * assertive 라이브 리전이라, 페이지에 상시로 놓인 안내 문구에 붙이면 페이지가 열릴
 * 때마다 스크린리더가 읽던 것을 끊고 끼어든다.
 *
 * **`colorScheme="danger"`가 자동으로 `role="alert"`이 되지 않는다.** 색은 시각적
 * 강조고 라이브 리전은 시점의 문제라 축이 다르다 — 아래 세 번째가 그 예다.
 */
export const Announce: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Alert {...args} title="미지정 — role 없음" colorScheme="primary">
        페이지에 상시로 있는 안내·주의 문구. 라이브 리전이 아니다.
      </Alert>
      <Alert {...args} announce="polite" colorScheme="success" title='polite — role="status"'>
        저장 완료처럼 급하지 않은 동적 알림.
      </Alert>
      <Alert {...args} announce="assertive" colorScheme="danger" title='assertive — role="alert"'>
        제출 실패처럼 즉시 알려야 하는 것. danger 색을 썼다고 자동으로 이렇게 되지는 않는다.
      </Alert>
    </div>
  ),
}

/**
 * `icon`은 소비자가 넘긴 노드를 그대로 놓는다 — 기본 아이콘은 없다(이 라이브러리는
 * 아이콘 세트를 배포하지 않는다). `align-items: flex-start`라 본문이 여러 줄이어도
 * 아이콘이 세로 가운데로 떠내려가지 않는다.
 */
export const WithIcon: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Alert {...args} icon={<InfoGlyph />} />
      <Alert {...args} icon={<InfoGlyph />} title="본문이 길어도 아이콘은 첫 줄 옆에 남는다">
        여러 줄에 걸친 본문. 여러 줄에 걸친 본문. 여러 줄에 걸친 본문. 여러 줄에 걸친 본문.
        여러 줄에 걸친 본문. 여러 줄에 걸친 본문. 여러 줄에 걸친 본문.
      </Alert>
    </div>
  ),
}

/**
 * `title`과 `icon`은 각각 없어도 된다. 없는 슬롯은 **래퍼 자체를 만들지 않아** 빈
 * 엘리먼트 때문에 `gap`이 벌어지는 일이 없다 — `icon={조건 && <Icon/>}`이 `false`를
 * 넘기는 흔한 형태까지 포함한다.
 */
export const OptionalSlots: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Alert {...args} title={undefined} icon={<InfoGlyph />}>
        title 없음 — 본문만
      </Alert>
      <Alert {...args} title="icon 없음 — 왼쪽 여백이 생기지 않는다" icon={undefined} />
      <Alert {...args} icon={false} title={undefined}>
        icon={'{false}'} — 빈 래퍼가 남지 않는다
      </Alert>
    </div>
  ),
}

/**
 * **닫기 버튼도 `onDismiss`도 없다**(스펙 §3-3). 핸들러를 부르려면 Alert가 버튼을
 * 렌더해야 하고 그러면 `onClick`이 생겨 `'use client'`가 붙는데, 그 순간 닫을 일이 없는
 * 정적 콜아웃까지 전부 클라이언트 컴포넌트가 된다.
 *
 * 닫기·재시도 같은 액션이 필요하면 소비자가 자기 클라이언트 컴포넌트에서 Alert를 감싸고
 * 버튼을 `children`에 넣는다. 그러면 Alert 자신은 서버 렌더 가능한 채로 남는다.
 */
export const WithAction: Story = {
  render: (args) => (
    <Alert {...args} colorScheme="danger" announce="assertive" title="제출에 실패했습니다">
      네트워크 연결을 확인한 뒤 다시 시도하세요.
      <div>
        <button type="button">다시 시도</button>
      </div>
    </Alert>
  ),
}

/**
 * `title`은 **항상 `<div>`다 — `<h*>`로 렌더하지 않는다**(스펙 §3-4). Alert는 자기가
 * 소비자 문서의 몇 번째 레벨에 놓이는지 알 수 없어 heading 레벨을 고를 수 없다.
 * 제목이 진짜 heading이어야 하는 자리라면 소비자가 `children`에 자기 `Heading`을 넣는다.
 */
export const TitleIsNotAHeading: Story = {
  render: (args) => (
    <Alert {...args} title="이 줄은 <div>다" icon={<InfoGlyph />}>
      heading이 필요하면 children에 직접 넣는다.
    </Alert>
  ),
}
