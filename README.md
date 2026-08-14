# @green9930/ui-kit

여러 사이드 프로젝트에서 재사용할 React UI 컴포넌트 킷. npm에 공개 배포하며, 소비하는 프로젝트가 어떤 스타일링 스택(Tailwind, CSS Modules, 일반 CSS, styled-components 등)을 쓰든 제약 없이 커스터마이징할 수 있게 설계했다.

- 런타임 의존성 0개. `react`/`react-dom`만 peer dependency.
- 컴포넌트 39개(Tier 1 27개 + 레이아웃 7개 + 표면 5개). 목록은 [아래](#컴포넌트-목록).
- ESM 전용. **번들러를 쓰는 앱에서는** CSS import 없이 바로 쓸 수 있다 — 각 컴포넌트가
  자기 CSS와 디자인 토큰 스타일시트를 스스로 가져온다. 반대로 번들러를 거치지 않는
  환경에서는 이 자동 import가 그대로 문제가 된다 — [테스트 환경 설정](#테스트-환경-설정) 참고.
- 배포되는 모든 CSS(토큰 + 컴포넌트 39개)는 `@layer uikit`에 담겨 있다. Tailwind v4를
  쓴다면 이것 때문에 **레이어 순서를 반드시 선언해야 한다** —
  [Cascade Layer 설정](#cascade-layer-설정-필수) 참고.
- 사용하지 않는 컴포넌트의 JS는 항상 트리셰이킹된다. **CSS가 같이 빠지는지는 번들러마다
  다르고, 실측으로 확인된 건 rolldown 하나뿐이다** — Vite 8이 기본 번들러로 쓰는
  rolldown에서는 안 쓰는 컴포넌트의 CSS도 함께 빠진다(이 저장소의 Vite 8 + rolldown
  1.2.3으로 실측). 반면 **Rollup 4 단독**과 **esbuild**는 둘 다 CSS를 걷어내지 못해
  사용하지 않는 컴포넌트의 스타일시트까지 전부 번들에 남는다(컴포넌트가 26개였을 때
  Rollup 4로 58,719 B 실측 — 컴포넌트가 늘어날 때마다 그만큼 커지므로 이 숫자
  자체를 지금 시점의 정확한 값으로 읽지 않는다). 두 번들러 모두 CSS side-effect
  import를 모듈 단위로만 판단하고, 그 모듈이 내보내는 이름 중 실제로 쓰인 게
  있는지까지는 추적하지 않기 때문이다. 어느 번들러든 디자인
  토큰(팔레트, 시맨틱 별칭, 다크 모드 오버라이드)은 항상 정확히 한 번만 포함되고
  컴포넌트 개수만큼 중복되지 않는다.

## 설치

```bash
pnpm add @green9930/ui-kit react react-dom
```

npm/yarn/bun으로도 설치할 수 있다. 패키지 매니저는 소비 측 자유이며, 이 저장소 자체의 개발에만 pnpm을 쓴다.

## 사용

```tsx
import { Button } from '@green9930/ui-kit'

function App() {
  return <Button colorScheme="primary">저장하기</Button>
}
```

## Cascade Layer 설정 (필수)

**Tailwind v4를 쓰는 프로젝트는 ui-kit의 어떤 컴포넌트도 import하기 전에, 전역 CSS
진입점 맨 위에서 레이어 순서를 선언해야 한다.**

```css
@layer theme, base, uikit, utilities;
```

**왜 필요한가.** ui-kit이 배포하는 모든 CSS(토큰 + 컴포넌트 39개)는 `@layer uikit`
안에 있다. CSS 명세상 이름 순서를 선언하지 않은 레이어는 **문서에 그 이름이 처음
등장한 순서**로 우선순위가 정해진다 — "선언"이든 실제 규칙이 든 `@layer` 블록이든
상관없이, 그 이름이 처음 나오는 지점이 그 레이어의 위치를 고정한다. ui-kit CSS는
컴포넌트를 import할 때 JS가 자동으로 주입하므로, **위 선언 자체가 ui-kit의 CSS보다
먼저 문서에 도달해야만** `uikit`이라는 이름이 이 선언에 의해 먼저 자리를 잡는다.
반대로 ui-kit CSS가 먼저 도달하면 `uikit`이 스스로 먼저 자리를 잡아버리고, 그 뒤에
오는 선언은 `uikit`의 위치를 더 이상 바꾸지 못한 채 나머지 이름들만 그 뒤에 새로
끼워 넣는다 — 결과가 완전히 달라진다(헤드리스 Chrome으로 실측):

| 선언의 위치 | ui-kit vs Tailwind preflight(`@layer base`) | ui-kit vs Tailwind 유틸리티(`@layer utilities`) |
| --- | --- | --- |
| ui-kit CSS **보다 먼저** | **ui-kit 승** ✅ — 버튼이 리셋에 뭉개지지 않는다 | **Tailwind 승** ✅ |
| ui-kit CSS **보다 나중** | **preflight 승** ❌ — 버튼 배경/모양이 리셋으로 뭉개진다(`background-color: rgba(0,0,0,0)`, `border-radius: 0px` 실측) | **Tailwind 승** ✅ |

즉 선언 텍스트가 맞아도 **위치가 늦으면 회귀가 생긴다** — Tailwind preflight가 ui-kit을
이겨버려서 버튼이 리셋으로 뭉개진다. 이건 아래 "감수하는 대가"가 받아들이기로 한
지점이 아니다(그건 **레이어를 전혀 안 쓴** 소비자 리셋 얘기다) — preflight는 원래
`@layer base`에 있어 이 문제가 나면 안 되는 조합인데, 선언 위치 하나로 생기는 순수한
회귀다.

**한 단계 위에서 같은 종류의 위험이 반복된다.** 이 저장소 맨 위 소개 불릿이 이미
적어둔 대로, ui-kit CSS 자체가 컴포넌트 import 시점에 JS로 주입되므로 "문서에서 언제
나타나는지"가 번들러/앱 구조에 따라 달라진다. 위 표의 "먼저/나중"도 그 등장 순서에
얽혀 있다 — 선언을 소스 코드 맨 위에 적어도, 번들러가 최종 산출물에서 그걸 ui-kit
CSS보다 뒤로 옮기면(코드 분할, CSS 추출 플러그인 순서 등) 표의 두 번째 행을 맞게 된다.
**가장 안전한 방법은 이 선언을 ui-kit을 import하는 코드와 같은 진입점의, 다른 모든
CSS import보다 앞에 두는 것**이고, 그래도 최종 산출물에서 실제로 먼저 오는지는 한 번
확인해두는 편이 좋다.

원인은 specificity가 아니라 레이어다: 레이어드 스타일 사이에서는 레이어 우선순위가
specificity보다 먼저 이기므로, `:where()`로 특이도를 낮춰둔 레이어 2의 전제 자체가
레이어 순서에 의존한다.

Tailwind v4를 쓰지 않는다면(플레인 CSS, CSS Modules, styled-components 등) 이 선언은
필요 없다 — 다만 아래 대가는 Tailwind 여부와 무관하게 여전히 적용된다.

### 감수하는 대가: 레이어 없는 전역 리셋이 ui-kit을 이긴다

CSS 명세상 **레이어가 없는 스타일은 항상 레이어가 있는 스타일을 이긴다** — specificity나
로드 순서와 무관하다. 그래서 레이어를 쓰지 않고 전역 엘리먼트 리셋을 직접 선언하는
소비자의 CSS는 이제 ui-kit을 이긴다.

```css
/* 레이어 없음, specificity (0,0,1) — 그런데도 @layer uikit 안의 모든 규칙을 이긴다 */
button {
  background: transparent;
  border-radius: 0;
}
```

Tailwind v4의 preflight는 `@layer base`에 들어가므로 이 문제가 발생하지 않는다. 문제가
되는 건 레이어를 쓰지 않고 `button {}`/`input {}` 같은 전역 엘리먼트 선택자를 직접 쓰는
소비자뿐이다. 그 소비자는 그 타입 선택자를 명시적으로 겨냥한 것이므로 이기는 쪽이 의도에
더 가깝다고 보고 이 대가를 감수한다 — 반대쪽(레이어를 전혀 쓰지 않는 것)은 Tailwind v4를
쓰는 소비자 전체의 `className` 오버라이드를 무력화하므로 손해가 훨씬 크다.

## 커스터마이징 3레이어

컴포넌트 스타일을 바꾸는 방법은 세 층으로 나뉘고, 아래로 갈수록 좁고 구체적인 조정이다.

### 레이어 1 — 토큰 오버라이드 (전역 테마)

색상, 간격, radius, 폰트 크기, 그림자, transition 전부 `--uikit-` 커스텀 프로퍼티를 참조한다. `:root`에 같은 이름으로 다시 선언하면 전역으로 바뀐다.

```css
:root {
  --uikit-color-primary-600: #ff5722;
  --uikit-radius-md: 12px;
}
```

토큰은 라이브러리 안에서 `:where(:root) { ... }`로 정의되어 있어 specificity가 0이다. 소비자가 평범한 `:root { ... }`(specificity 1)로 선언하면 로드 순서와 무관하게 항상 이긴다.

### 레이어 2 — className (개별 조정)

모든 컴포넌트는 `className` prop을 받아 내부 클래스 뒤에 병합한다.

```tsx
<Button className="my-custom-class">저장</Button>
<Button className="rounded-full bg-red-500 px-8">Tailwind로 직접 조정</Button>
```

내부 스타일 규칙은 전부 클래스 1개 수준의 specificity(`(0,1,0)`)로 맞춰져 있다. CSS Modules 해시 클래스든 attribute selector(`[data-variant='solid']` 등)든 마찬가지다. 소비자의 클래스도 같은 specificity 1개짜리라 **동점**이 되고, CSS는 동점일 때 문서에 나중에 실린 스타일시트를 채택한다. 라이브러리를 먼저 import하고 자기 CSS(전역 스타일, Tailwind 산출물 등)를 그 뒤에 로드하는 일반적인 앱 구조에서는 소비자 스타일시트가 항상 나중이라 실질적으로 항상 이긴다.

이 동점 논리는 **같은 레이어 안에서만** 성립한다. ui-kit CSS는 `@layer uikit`에 있고 Tailwind v4 유틸리티는 `@layer utilities`에 있는데, 레이어가 다르면 specificity·로드 순서보다 레이어 순서가 먼저 이긴다 — 그래서 Tailwind v4를 쓴다면 [Cascade Layer 설정](#cascade-layer-설정-필수)의 `@layer` 선언이 이 레이어 자체가 성립하기 위한 전제 조건이다. 선언하지 않으면 위 문단의 "실질적으로 항상 이긴다"가 성립하지 않는다.

### 레이어 3 — 네이티브 props 통과 + asChild

모든 컴포넌트가 `forwardRef`를 쓰고 대응하는 네이티브 엘리먼트의 props를 상속한 뒤 그대로 전달한다. **다만 몇 개는 일부러 빼거나 좁힌다** — 전부 그 컴포넌트의 계약이 깨지는 것을 런타임 경고가 아니라 타입 레벨에서 막기 위한 것이다.

| 컴포넌트 | prop | 처리 |
|---|---|---|
| Input, Checkbox, Radio, Switch | `size` | **뺀다**. 크기 단계(`sm`/`md`/`lg`)에 이름을 내줬다 — 네이티브 `size`(문자 수)와 뜻이 다르다 |
| Checkbox, Radio, Switch | `type` | **뺀다**. `checkbox`/`radio` 고정. 바꾸면 컴포넌트가 그리는 시각적 면과 실제 컨트롤이 어긋난다 |
| ErrorMessage | `role` | **뺀다**. `role="alert"` 고정. 다른 role로 덮으면 오류 메시지가 알림되지 않는다 |
| Divider, Image | `children` | **뺀다**. 렌더할 자리가 없다(Divider는 `label`, Image는 `fallback`이 그 역할) |
| IconButton, ProgressBar | `aria-label` | **필수로 좁힌다**. 접근 가능한 이름을 가질 다른 경로가 없어, 빠뜨리면 컴파일이 실패해야 한다 |
| Spinner | `aria-label` | **좁힌다**(기본값 `'Loading'`이라 여전히 선택) |

`disabled`/`readOnly`는 **빼지 않는다** — Input과 Textarea는 네이티브 이름과 `isDisabled`/`isReadOnly`를 둘 다 받고, 둘 다 넘어오면 `isDisabled ?? disabled`로 해석한다. `<Input {...register('email')} />`처럼 react-hook-form이나 Formik의 필드 props를 그대로 펼칠 수 있다.

`className`과 `style`은 항상 **같은 엘리먼트**에 붙는다. 래퍼를 두는 컴포넌트(Input, Textarea, Checkbox, Radio, Switch 등)에서도 둘 다 그 래퍼로 가고, `ref`만 안쪽 네이티브 컨트롤을 가리킨다 — `.focus()`의 대상은 실제 입력 요소여야 하기 때문이다.

```tsx
<Button ref={btnRef} data-testid="save-button" aria-describedby="save-hint" onPointerDown={...} />
```

렌더 엘리먼트를 완전히 바꿔야 하면(예: 라우터 `Link`를 버튼처럼 보이게) `asChild`를 쓴다. `as` prop은 없다 — 자식 엘리먼트에 Button의 props와 스타일을 병합해 그대로 렌더링한다.

```tsx
import { Link } from 'react-router-dom'

<Button asChild>
  <Link to="/next">이동</Link>
</Button>
```

`asChild`의 자식은 반드시 React element 하나여야 한다(문자열이나 fragment는 불가).

**`asChild`를 갖는 것은 12개다** — Tier 1의 `Button`, `Link`, `Badge`, `VisuallyHidden`, [레이아웃](#레이아웃-컴포넌트-tier-2)의 `Stack`, `Grid`, `Container`, `Center`, 그리고 [표면](#표면-컴포넌트-card-alert)의 `Card`, `CardHeader`, `CardBody`, `CardFooter`. (`Icon`은 이 목록에 없다 — 토글이 없고 **항상** 자식 `svg`를 클론하는 asChild *전용* 컴포넌트라, 켜고 끌 스위치 자체가 없다.) 나머지는 의도적으로 갖지 않는다. 폼 컨트롤들은 숨긴 native input + 보이는 면 + 라벨을 형제로 렌더해서 복제할 자식 자체가 없고, `Heading`은 `asChild`를 주면 렌더 태그가 소비자 것이 되면서 `aria-level`이 사라져 heading 의미를 잃는다. `Spacer`/`ScrollArea`/`Sticky`는 항상 div 하나뿐이라 시맨틱을 바꿀 이유가 없다. 한번 공개한 API는 빼는 게 파괴적 변경이라, 확실한 수요가 있는 것만 열었다.

## variant / size / colorScheme

세 축은 **이름만 공통이고 값은 컴포넌트마다 다르다.** 전역으로 통하는 `variant` 목록이나 `size` 목록 같은 것은 없다 — 예를 들어 `variant`는 Button에서 `solid|outline|ghost|link`, Badge/Tag에서 `solid|subtle|outline`, Input/Textarea에서 `outline|filled`, Code에서 `inline|block`이고, `size`는 Button에서 `sm|md|lg`, Text/Avatar에서 `xs`~`xl`, Kbd에서 `sm|md`이며 아예 크기 축이 없는 컴포넌트도 많다.

어떤 컴포넌트가 어떤 값을 받는지는 **에디터의 자동완성과 Storybook**이 정답이다. `pnpm storybook`(또는 배포된 Storybook)의 각 컴포넌트 Docs 탭에 실제 타입에서 생성된 prop 표가 있다. 여기에 같은 표를 복사해두면 곧 어긋난다.

`colorScheme`만은 값 집합이 하나다 — 색은 컴포넌트가 아니라 테마가 정하기 때문이다.

| 축 | 값 |
|---|---|
| `colorScheme` | `primary` \| `secondary` \| `danger` \| `warning` \| `success` (임의의 문자열도 타입 에러 없이 통과한다 — 아래 커스텀 colorScheme 참고) |

`colorScheme`은 색이 **의미를 나르는** 11개만 받는다: Button, IconButton, Link, Checkbox, Radio, Switch, Badge, Tag, Alert, Spinner, ProgressBar. 나머지는 시맨틱 색 토큰만 읽는다.

```tsx
<Button variant="outline" size="lg" colorScheme="danger">삭제</Button>
```

### 커스텀 colorScheme

`colorScheme`은 다섯 가지 기본값 외에 임의의 문자열도 받는다. CSS에서 그 이름으로 `data-scheme` 슬롯을 정의해두면 그대로 동작한다.

**아래 12개가 전부이고, 전부 필요하다.** 컴포넌트 CSS는 이 슬롯들을 `var()` 폴백 없이 읽는다 — 하나라도 빠뜨리면 그 슬롯을 쓰는 부분이 조용히 투명해진다(예전 이 문서가 `subtle-*` 두 개를 빠뜨려, 레시피를 그대로 따르면 Badge와 Tag가 기본 variant에서 배경 없는 맨 텍스트로 렌더됐다).

```css
[data-scheme='brand'] {
  /* solid — Button, IconButton, Badge, Tag, Alert, Checkbox/Radio의 체크된 면,
     Switch의 켜진 트랙, ProgressBar의 채움 */
  --uikit-scheme-solid-bg: #ff5722;
  --uikit-scheme-solid-bg-hover: #e64a19;
  --uikit-scheme-solid-bg-active: #d84315;
  --uikit-scheme-solid-fg: #ffffff;

  /* subtle — Badge·Tag·Alert의 **기본** variant다. 빠뜨리면 배지가 투명해진다 */
  --uikit-scheme-subtle-bg: #fff3ee;
  --uikit-scheme-subtle-fg: #b03a12;

  /* outline — Button, IconButton, Badge, Tag, Alert */
  --uikit-scheme-outline-border: #ff5722;
  --uikit-scheme-outline-fg: #b03a12;
  --uikit-scheme-outline-bg-hover: #fff3ee;

  /* ghost — Button, IconButton, 그리고 Link와 Spinner의 글자/획 색 */
  --uikit-scheme-ghost-fg: #b03a12;
  --uikit-scheme-ghost-bg-hover: #fff3ee;

  /* focus-visible 링 — 위 11개 중 포커스를 받는 것 전부(Alert는 포커스를 받지 않는다) */
  --uikit-scheme-focus-ring: #ff5722;
}
```

선택 슬롯이 하나 있다. `--uikit-scheme-glow`는 Button과 IconButton의 solid variant가 `var(--uikit-scheme-glow, 0 0 #0000)`으로 읽는 `box-shadow`이고, 기본 스킴들은 다크 모드에서만 정의한다. 선언하지 않으면 폴백으로 꺼지므로 필수가 아니다.

```tsx
<Button colorScheme="brand">커스텀 스킴</Button>
```

다크 모드까지 지원하려면 같은 12개를 다크용 값으로 한 벌 더 선언한다. 선택자 모양은 라이브러리 기본 스킴과 같다.

```css
[data-theme='dark'] [data-scheme='brand'] { /* ... 같은 12개 ... */ }
```

## 다크 모드

`data-theme="dark"`를 상위 엘리먼트(보통 `<html>` 또는 `<body>`)에 지정하면 모든 시맨틱 색상 별칭과 스킴 슬롯이 다크용 값으로 바뀐다. 컴포넌트 CSS는 라이트/다크 두 벌이 아니라 별칭만 참조하는 한 벌이다.

```html
<html data-theme="dark">
  ...
</html>
```

```tsx
document.documentElement.dataset.theme = 'dark' // 런타임 토글
```

## 알아둘 캐베어트 2가지

### 1. `font-family`의 specificity 동점은 로드 순서에 좌우된다

`font-family`만 예외적으로 specificity를 0으로 낮춰서(`:where(.button) { font-family: ... }`), 소비자가 일반 타입 선택자로 덮어쓸 수 있게 했다.

```css
button { font-family: 'Pretendard'; } /* specificity (0,0,1) > (0,0,0) — 항상 이긴다 */
```

그런데 소비자가 `*` 전체 선택자로 폰트를 바꾸면 이쪽도 specificity가 `(0,0,0)`이 되어 동점이 되고, 이 경우는 문서에 나중에 실린 스타일시트가 이긴다.

```css
* { font-family: 'Pretendard'; } /* :where(.button)과 동점 — 로드 순서로 결정됨, 예측 어려움 */
```

`font-family` 이외의 속성(색상, 간격 등)은 이 예외를 적용하지 않고 일반 specificity를 유지한다. 그중 `className`으로 덮어쓰는 속성들은 위 레이어 2에서 설명한 대로 "동점 + 나중에 로드"로 이기는 것이고, `font-family`만 진짜로 무조건 이기는 `(0,0,0)`이라는 점이 다르다.

### 2. breakpoint는 런타임에 오버라이드할 수 없다 (아직 쓰이는 곳은 없다)

**현재 39개 컴포넌트 중 breakpoint 미디어쿼리를 쓰는 것은 하나도 없다.**(`Skeleton`이 `prefers-reduced-motion`을, `tokens.css`가 같은 쿼리로 duration 토큰을 다루지만 둘 다 폭과 무관한 사용자 설정 쿼리다.) breakpoint는 예약된 장치이고, 아래는 반응형 동작이 생겼을 때 미리 알아둬야 할 성질이다 — 지금 당장 영향받는 스타일은 없다. [레이아웃 컴포넌트](#레이아웃-컴포넌트-tier-2)가 반응형 prop을 일부러 열지 않은 이유도 이 절이 설명하는 성질과 같은 데서 나온다 — 그쪽 절이 직접 예시를 싣는다.

미디어쿼리는 CSS 커스텀 프로퍼티(`var()`)를 읽지 못한다.

```css
@media (min-width: var(--uikit-bp-md)) { } /* 동작하지 않음 — 브라우저가 무시한다 */
```

그래서 breakpoint는 빌드 타임에 `postcss-custom-media`로 고정된 값(`sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px)이며, 다른 토큰처럼 `:root`에서 재정의할 수 없다. 바꾸려면 라이브러리를 포크하거나, 해당 컴포넌트의 반응형 동작이 필요 없는 경우 직접 CSS로 미디어쿼리를 재작성해야 한다.

## 테스트 환경 설정

앱 번들러는 CSS import를 알아서 처리하지만 **테스트 러너는 그렇지 않다.** 각 컴포넌트가 자기 CSS를 직접 import하므로, CSS를 이해하지 못하는 러너에서는 그 import가 그대로 에러가 된다. 플레인 Node에서 `import('@green9930/ui-kit')`을 하면 `Unknown file extension ".css"`로 던진다.

- **Vitest**: `test.css: true`를 켜거나(스타일까지 실제로 적용된다), 아무 설정도 안 하면 Vitest가 CSS import를 빈 모듈로 처리해 그냥 통과한다. 계산된 스타일을 단언할 게 아니면 추가 설정이 필요 없다.
- **Jest**: `moduleNameMapper`로 CSS를 스텁해야 한다.

  ```js
  // jest.config.js
  moduleNameMapper: { '\\.css$': '<rootDir>/__mocks__/styleMock.js' },
  ```

- **번들러 없는 Node**(SSR 스모크 테스트 등): CSS를 처리하는 로더가 필요하다.

## 레이아웃 컴포넌트 (Tier 2)

`Stack`, `Grid`, `Container`, `Center`, `Spacer`, `ScrollArea`, `Sticky` 7개.
Tier 1은 정해진 모양에 variant 몇 개였지만, 이 7개는 **값을 받는다**(`gap`,
`columns`, `offset` 등). `Box`/`Flex`/`VStack`/`HStack`은 의도적으로 만들지
않았다 — `Box`는 값 없는 `<div>`이거나 스타일 prop 시스템(이 라이브러리가 거부한
Chakra식 접근)이 되어야 하고, `Flex`/`VStack`/`HStack`은 `<Stack direction="row">`
로 충분한 이름만 다른 별칭이라 API가 늘어나는 대가에 값하지 않는다. 상세 스펙은
`docs/superpowers/specs/2026-08-11-tier2-layout.md` 참고.

### 값은 토큰 키만 받는다 (자유 값 금지)

`gap`(Stack/Grid), `columnGap`/`rowGap`(Grid), `padding`(Container,
CardHeader/CardBody/CardFooter), `size`(Spacer), `offset`(Sticky)은 간격 토큰
키(`0`/`1`/`1.5`/`2`/`3`/`4`/`5`/`6`/`8`/`10`/`12`/`16`, `--uikit-space-*`와 1:1 대응)만
받는다. Card의 세 하위 컴포넌트는 Tier 2가 아니지만 같은 규칙을 그대로 따른다
([아래 표면 컴포넌트](#표면-컴포넌트-card-alert) 참고).

```tsx
<Stack gap={4} />          // ✅ --uikit-space-4
<Stack gap="1.5rem" />     // ❌ 타입 에러 — 자유 값은 막혀 있다
```

자유 값을 열지 않는 이유: 열어두면 디자인 시스템 밖 값이 이 prop 하나로 상시로
새 들어와 토큰을 만든 이유 자체가 희미해진다. `gap={0}`과 `gap` 생략은 다르다 —
`0`은 `--uikit-space-0`을 명시적으로 선언하고, 생략은 그 커스텀 프로퍼티 자체를
선언하지 않아 컴포넌트 CSS의 폴백(보통 0)이 대신 적용된다.

**예외 둘: `Grid.minItemWidth`, `ScrollArea.maxHeight`.** 이 둘만 자유 CSS 길이
문자열(`"12rem"`, `"400px"`)을 받는다 — "적절한 카드 최소 폭"이나 "적절한 스크롤
영역 높이"는 콘텐츠마다 다른 인스턴스별 런타임 값이라 유한한 간격 사다리로 미리
못 박을 수 없기 때문이다(`AspectRatio`의 `ratio`와 같은 성격 — 그쪽도 디자인
토큰이 아니라 소비자가 매번 다르게 넘기는 값이다). 나머지 모든 간격 prop은 위
규칙을 예외 없이 따른다.

### `Grid`의 `columns`와 `minItemWidth`

`columns='auto-fill'`은 `minItemWidth`와 함께 써야 한다.

```tsx
<Grid minItemWidth="12rem" />                     // ✅ 반응형 auto-fill (columns 생략 가능)
<Grid columns="auto-fill" minItemWidth="12rem" /> // ✅ 위와 완전히 동일
<Grid columns="auto-fill" />                       // ⚠️ grid-template-columns를 선언하지 않는다(1열로 쌓인다)
<Grid columns={3} minItemWidth="12rem" />          // columns(숫자)가 항상 이긴다 — minItemWidth는 무시된다
```

`minItemWidth` 없는 `auto-fill`을 그냥 통과시키지 않는 이유: 하한 없는 `auto-fill`은
트랙이 무한정 좁아지려 들어 사실상 의미가 없고, 억지 기본 폭을 CSS에 리터럴로
박아 넣는 것도 이 라이브러리의 "컴포넌트 CSS에 리터럴 치수 금지" 규칙과 부딪힌다.

### 반응형 prop은 없다 — breakpoint 토큰으로 직접 처리한다

`direction={{ base: 'column', md: 'row' }}` 같은 반응형 prop은 만들지 않았다.
breakpoint마다 변수를 심는 미디어 쿼리를 prop × breakpoint 개수만큼 미리 깔아야
하고, API 표면도 그만큼 커진다. 이미 있는 breakpoint 값([위 캐베어트](#2-breakpoint는-런타임에-오버라이드할-수-없다-아직-쓰이는-곳은-없다) 참고 — `sm` 640px / `md` 768px / `lg` 1024px / `xl` 1280px, 빌드 타임 고정)으로 소비자가 직접 처리한다:

```css
.my-hero { display: flex; flex-direction: column; }

@media (min-width: 768px) {
  .my-hero { flex-direction: row; }
}
```

```tsx
<Stack asChild className="my-hero">
  <div>{/* ... */}</div>
</Stack>
```

### 서버 컴포넌트에서 그대로 렌더된다

7개 전부 훅도 상태도 없어 `'use client'`가 없다 — Server Component에서 그대로
쓸 수 있다. `asChild`(Stack/Grid/Container/Center에만 있다)로 페이지 껍데기에
시맨틱 태그를 직접 고를 수 있다:

```tsx
// app/page.tsx — Server Component, 클라이언트 경계 없이 그대로 렌더된다
export default function Page() {
  return (
    <Container asChild size="lg">
      <main>
        <Stack asChild gap={4}>
          <ul>{/* ... */}</ul>
        </Stack>
      </main>
    </Container>
  )
}
```

## 표면 컴포넌트 (Card, Alert)

`Card`, `CardHeader`, `CardBody`, `CardFooter`, `Alert`. 배경·테두리·반경·그림자를 그리는
첫 컴포넌트들이다(그 전까지는 카드 하나 그리려면 소비자가 매번 직접 썼다).

```tsx
<Card variant="elevated">
  <CardHeader>결제 정보</CardHeader>
  <CardBody>카드 번호와 청구지 주소를 확인하세요.</CardBody>
  <CardFooter divider={false}>마지막 수정: 어제</CardFooter>
</Card>
```

`variant`는 `outline`(기본) / `elevated` / `filled`다. Badge·Tag의 동명 축과 **의미가
다르다** — 저기서는 색 농도(`solid`가 꽉 찬 배경)지만 Card에서는 떠 있는 정도다.

### `Card` 자신에게는 `padding`이 없다

여백은 `CardHeader`/`CardBody`/`CardFooter`가 각자 갖는다(`padding`은 간격 토큰 키만
받는다 — 위 [토큰 키만](#값은-토큰-키만-받는다-자유-값-금지) 규칙과 같다).
카드 상단 전면 이미지를 좌우 여백 없이 넣을 수 있게 하려는 것이다:

```tsx
<Card>
  <img src="/cover.jpg" alt="" style={{ width: '100%', display: 'block' }} />
  <CardBody>이미지는 모서리까지 닿고, 본문에만 여백이 붙는다</CardBody>
</Card>
```

**대가는 `<Card>텍스트</Card>`처럼 하위 컴포넌트 없이 쓰면 내용이 테두리에 그대로
붙는다는 것이다. 버그가 아니라 규약이다** — 여백이 필요하면 `CardBody`로 감싼다.

`overflow: hidden`은 걸지 않는다. 걸면 위 이미지의 모서리는 반경대로 깎이지만 카드 안
`Input`/`Textarea`의 포커스 링(3px `box-shadow`)까지 같이 잘려 WCAG 2.4.7이 걸린다.
이미지 모서리는 소비자가 직접 `overflow: hidden`을 주면 되지만 잘린 포커스 링은 되돌릴
수 없어서, 되돌릴 수 있는 쪽을 소비자에게 넘겼다. 같은 이유로 `interactive` prop도
없다 — 클릭 가능한 카드는 `<Card asChild><a href>`로 만든다.

`CardHeader`/`CardFooter`의 구분선은 기본으로 켜져 있고 `divider={false}`로 끈다.

### `Alert` — 콜아웃

```tsx
<Alert colorScheme="warning" title="결제 수단을 확인하세요" icon={<Icon>{svg}</Icon>}>
  등록된 카드가 이번 달 말에 만료됩니다.
</Alert>
```

`variant`는 `subtle`(기본) / `outline` / `solid`이고, `Badge`·`Tag`와 **같은 어휘를 일부러
재사용했다** — 저기서와 똑같이 색 농도를 뜻하고 읽는 `--uikit-scheme-*` 슬롯까지 같다.
(Card가 같은 이름을 거부한 것과 모순이 아니다: 거기서는 이름이 같아도 의미가 달랐다.)
`colorScheme` 기본값은 `primary`(= 정보성 알림)다. 별도의 `info` 스킴은 없다 —
필요하면 [커스텀 colorScheme](#커스텀-colorscheme) 경로로 소비자가 정의한다.

**기본으로는 `role`이 아예 붙지 않는다.** `role="alert"`은 assertive 라이브 리전이라,
페이지에 상시로 놓인 안내 문구에 붙이면 페이지가 열릴 때마다 스크린리더가 읽던 것을
끊고 끼어든다. 라이브 리전이 필요할 때만 `announce`로 켠다:

| `announce` | 렌더 | 쓰는 곳 |
|---|---|---|
| 미지정(기본) | role 없음 | 페이지에 상시로 있는 안내·주의 문구 |
| `'polite'` | `role="status"` | 저장 완료처럼 급하지 않은 동적 알림 |
| `'assertive'` | `role="alert"` | 제출 실패처럼 즉시 알려야 하는 것 |

**`colorScheme="danger"`가 자동으로 `role="alert"`이 되지 않는다.** 색은 시각적 강조고
라이브 리전은 시점의 문제라 축이 다르다.

`title`은 **항상 `<div>`로 렌더한다.** Alert는 자기가 소비자 문서의 몇 번째 레벨에
놓이는지 알 수 없어 `<h*>`를 고를 수 없다 — 제목이 진짜 heading이어야 하는 자리라면
`children`에 직접 `Heading`을 넣는다. `icon`은 넘긴 노드를 그대로 놓는다(이 라이브러리는
아이콘 세트를 배포하지 않아 기본 아이콘이 없다). 둘 다 없으면 래퍼 자체를 만들지 않아
빈 엘리먼트 때문에 간격이 벌어지지 않는다.

**닫기 버튼도 `onDismiss`도 없다.** 핸들러를 부르려면 Alert가 버튼을 렌더해야 하고
그러면 `onClick`이 생겨 `'use client'`가 붙는데, 그 순간 닫을 일이 없는 정적 콜아웃까지
전부 클라이언트 컴포넌트가 된다. 닫기가 필요하면 소비자가 자기 클라이언트 컴포넌트에서
Alert를 감싸고 `Button`을 `children`에 넣는다. 같은 이유로 `asChild`도 없다 — Alert는
안에 아이콘/타이틀/본문 래퍼를 갖고 있어 루트만 바꿔서 얻는 게 작다.

## 컴포넌트 목록

39개(Tier 1 27개 + 레이아웃 7개 + 표면 5개). 각 컴포넌트의 prop 표는 Storybook의 Docs 탭에 있다.

| 분류 | 컴포넌트 |
|---|---|
| Action | `Button`, `IconButton`, `Link` |
| Form | `Input`, `Textarea`, `Checkbox`, `Radio`, `Switch`, `Label`, `HelperText`, `ErrorMessage` |
| Display | `Text`, `Heading`, `Badge`, `Tag`, `Avatar`, `Icon`, `Code`, `Kbd` |
| Status | `Spinner`, `ProgressBar`, `Skeleton`, `Divider` |
| Utility | `Image`, `AspectRatio`, `VisuallyHidden` |
| Composite | `FormField` |
| Layout | `Stack`, `Grid`, `Container`, `Center`, `Spacer`, `ScrollArea`, `Sticky` |
| Surface | `Card`, `CardHeader`, `CardBody`, `CardFooter`, `Alert` |

## 개발

```bash
pnpm install
pnpm test              # Vitest
pnpm build              # tsc --noEmit && vite build
pnpm storybook          # 컴포넌트 쇼케이스 + Foundation 토큰 문서
pnpm build-storybook
```

## 라이선스

MIT
