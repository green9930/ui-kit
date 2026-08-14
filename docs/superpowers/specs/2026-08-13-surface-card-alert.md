# 표면(surface) 계열 — Card / Alert 스펙

**상태**: 결정 완료, 구현 대기
**선행**: Tier 1 27개, Tier 2 레이아웃 7개, cascade layer, RSC 클라이언트 경계
**계기**: "container 레이아웃에 디자인 요소가 너무 없는 것 아니냐"

---

## 1. 무엇이 빠져 있었나

Container가 비어 있는 것은 의도다. `Container.module.css`는 `max-width`,
`margin-inline`, `padding`, `width` 넷만 선언한다. 여기에 `bg`·`border`·`shadow`를
열면 그건 Box이고, Box를 만들지 않기로 한 이유(Tier 2 스펙 §3)와 정면으로 부딪힌다.

**진짜 구멍은 표면을 그리는 컴포넌트가 34개 중 하나도 없다는 것이다.**

근거 — 죽어 있는 토큰 5개:

| 토큰 | 정의 위치 | 읽는 컴포넌트 |
| --- | --- | --- |
| `--uikit-shadow-sm/md/lg/xl` | `semantic.css:47-50`, 다크 `:74-77` | **0개** |
| `--uikit-color-surface` | `semantic.css:21`, 다크 `:55` | **0개** |

`semantic.css:14`의 주석이 이미 이 상태를 인정하고 있다 — "예약 토큰이다, Tier 1 중
읽는 것이 없다".

증거가 하나 더 있다. `Sticky.stories.tsx:26`이 배경을 **인라인으로 직접 쓴다**:

```jsx
background: 'var(--uikit-color-surface)',
```

스토리 작성자조차 라이브러리 안에서 표면을 얻을 방법이 없어 손으로 썼다. 소비자도
같은 처지다 — 카드 하나 그리려면 배경·테두리·반경·그림자를 매번 직접 쓴다.

로드맵상 `Card`는 Tier 3 "컨테이너" 그룹(Card, Accordion, Alert/Callout, AvatarGroup)에
있다. 그중 **표면을 그리는 둘(Card, Alert)만 앞당긴다.** Accordion은 개폐 상태와 퇴장
애니메이션이 필요해 성격이 다르고, AvatarGroup은 표면과 무관하다.

---

## 2. Card

### 2-1. variant — 자기 축을 새로 선언한다

```ts
export type CardVariant = 'outline' | 'elevated' | 'filled'
```

| variant | 배경 | 테두리 | 그림자 |
| --- | --- | --- | --- |
| `outline` (기본) | `--uikit-color-surface` | `thin` + `--uikit-color-border` | 없음 |
| `elevated` | `--uikit-color-surface` | 없음 | `--uikit-shadow-md` |
| `filled` | `--uikit-card-filled-bg` | 없음 | 없음 |

> **정정** — 초안은 `filled`가 `--uikit-color-surface-subtle`을 직접 읽게 했다. 다크에서
> 깨진다: `--uikit-color-surface-subtle`과 `--uikit-color-surface`가 **둘 다 gray-800**
> 이라(`semantic.css:55-56`) `filled`와 `outline`의 배경이 같은 값이 된다. 위 표가 약속한
> "filled = 다른 면 색"이 다크에서 성립하지 않는다. 구현자가 발견하고 리뷰어가 독립적으로
> 재현했다.
>
> 그래서 Card 전용 토큰 `--uikit-card-filled-bg`를 둔다 — 라이트는
> `--uikit-color-surface-subtle`(gray-50), 다크는 `gray-700`. 파급이 Card에서 끝나고
> `surface-subtle`을 읽는 기존 6개(Input, Textarea, Code, Kbd, Avatar, Image)는 손대지
> 않는다.
>
> 테마마다 의미가 뒤집힌다 — 라이트에서 `filled`는 페이지 배경보다 어두워 **들어가** 보이고,
> 다크에서는 `surface`보다 밝아 **떠올라** 보인다. 의도한 것이다. 양쪽 다 "구분되는 면"으로
> 읽히는 것이 목적이고, 다크에서 떠오른 면이 더 밝아지는 것은 통상적인 규칙이다.
>
> `--uikit-color-surface-subtle`의 다크 값을 고치는 안은 택하지 않았다. 근본적이지만
> Input의 disabled/readonly 배경과 Kbd·Code·Avatar·Image가 전부 밝아져 명도 대비를 다시
> 재약해야 하고, 범위가 이 사이클을 벗어난다.

Badge/Tag의 `solid | subtle | outline`을 재사용하지 않는다. 저 축은 **색 농도**를
뜻하는데(`solid` = 스킴 색이 꽉 찬 배경) Card의 축은 **떠 있는 정도**다. 같은 이름이
다른 의미를 가지면 소비자가 매번 어느 쪽인지 확인해야 한다. Badge가 `Variant`를
재사용하지 않고 `BadgeVariant`를 새로 선언한 것과 같은 판단이다(`Badge.tsx:17-19`).

세 variant 모두 테두리를 `thin solid transparent`로 깔고 색만 바꾼다(Badge와 같은
처방). variant를 바꿔도 박스 크기가 1px씩 흔들리지 않는다.

### 2-2. Card는 표면만, 여백은 하위 컴포넌트가

`Card` 자신에게는 **`padding` prop이 없다.** 여백은 `CardHeader` / `CardBody` /
`CardFooter`가 각자 갖는다.

이유는 **full-bleed**다. Card에 여백이 있으면 카드 상단 전면 이미지를 넣을 수 없다 —
좌우에 항상 여백이 남는다. 여백을 하위로 내리면 `<Card><img/><CardBody>…`가 그대로
동작한다.

대가: `<Card>텍스트</Card>`처럼 하위 컴포넌트 없이 쓰면 **텍스트가 테두리에 붙는다.**
이건 버그가 아니라 규약이므로 Storybook 스토리와 README에 명시한다.

세 하위 컴포넌트는 `padding?: SpaceToken`으로 기본값을 덮을 수 있다. Container의
`padding`과 같은 방식이다(토큰 키만, 자유 값 불가, 인라인 커스텀 프로퍼티로 전달).

### 2-3. 구분선

`CardHeader`는 `border-bottom`, `CardFooter`는 `border-top`을 기본으로 그린다
(`thin` + `--uikit-color-border`). `divider={false}`로 끈다.

기본을 참으로 두는 이유: 구분선이 없는 헤더는 `<CardBody>` 안의 `<Heading>`과
렌더 결과가 같아져 `CardHeader`를 쓸 이유가 사라진다. 이 컴포넌트가 존재하는 값은
**여백 + 구분선**이다.

### 2-4. 다루지 않기로 한 것

**`overflow: hidden`을 걸지 않는다.** 걸면 상단 이미지 모서리가 반경대로 깎이지만,
동시에 **카드 안 컨트롤의 포커스 링이 잘린다.** Input/Textarea의 포커스 표시는
`box-shadow`로 그린 3px 링이고(sizing 스펙 §2), 카드 가장자리에 붙은 입력에서 이게
잘리면 WCAG 2.4.7이 걸린다. 이미지 모서리는 소비자가 `overflow: hidden`을 직접 주면
되지만 잘린 포커스 링은 소비자가 되돌릴 수 없다. 되돌릴 수 있는 쪽을 소비자에게 넘긴다.

**`interactive` prop을 만들지 않는다.** 클릭 가능한 카드는 `<Card asChild><a href>`로
소비자가 만든다. 카드 안에 또 링크가 있는 구성(중첩 링크)이 흔한데, 라이브러리가
`interactive`를 제공하면 그 구성을 권장하는 신호가 된다.

**반경은 prop이 아니다.** `--uikit-card-radius`(기본 `--uikit-radius-lg` = 8px) 하나로
고정한다. 토큰 오버라이드로 바꾼다.

### 2-5. API

| 컴포넌트 | props |
| --- | --- |
| `Card` | `variant`(기본 `outline`), `asChild` |
| `CardHeader` | `padding`, `divider`(기본 참), `asChild` |
| `CardBody` | `padding`, `asChild` |
| `CardFooter` | `padding`, `divider`(기본 참), `asChild` |

닷 표기(`Card.Header`)를 쓰지 않는다. `forwardRef` 객체에 프로퍼티를 붙이면 번들러가
하위 컴포넌트를 트리셰이킹하지 못하고, 이 저장소가 한 번도 쓴 적 없는 패턴이라
규약이 하나 늘어난다. 개별 named export로 배럴에 올린다.

---

## 3. Alert

### 3-1. 스킴 기전은 Badge 것을 그대로 쓴다

`data-scheme={colorScheme}` + `--uikit-scheme-*` 슬롯. 새 색 토큰을 만들지 않는다.

```ts
export type AlertVariant = 'subtle' | 'outline' | 'solid'
```

여기서는 Badge/Tag의 어휘를 **그대로 재사용한다.** Alert의 축은 실제로 색 농도이고,
읽는 슬롯도 Badge와 완전히 같다(`subtle-bg`/`subtle-fg`, `outline-border`/`outline-fg`,
`solid-bg`/`solid-fg`). §2-1에서 Card가 재사용을 거부한 것과 모순이 아니다 — 판단
기준은 "이름이 같으면 의미도 같은가"이고, Alert는 같고 Card는 다르다.

기본값은 `subtle`, `colorScheme` 기본값은 `primary`(= 정보성 알림). 별도의 `info`
스킴을 만들지 않는다 — `ColorScheme`에 없는 값이고, 소비자가 `[data-scheme='info']`로
직접 정의하는 경로가 이미 열려 있다.

### 3-2. `role="alert"`을 기본값으로 두지 않는다

`role="alert"`은 assertive 라이브 리전이다. 정적인 안내 문구에 붙이면 **페이지가 열릴
때마다 스크린리더가 읽던 것을 끊고 끼어든다.** 페이지에 상시로 놓인 콜아웃은 라이브
리전이 아니다.

```ts
announce?: 'polite' | 'assertive'   // 기본 undefined = 라이브 리전 아님
```

| 값 | 렌더 | 쓰는 곳 |
| --- | --- | --- |
| 미지정(기본) | role 없음 | 페이지에 상시로 있는 안내·주의 문구 |
| `'polite'` | `role="status"` | 저장 완료처럼 급하지 않은 동적 알림 |
| `'assertive'` | `role="alert"` | 제출 실패처럼 즉시 알려야 하는 것 |

`colorScheme="danger"`가 자동으로 `role="alert"`이 되지 않는다. 색은 시각적 강조고
라이브 리전은 시점의 문제라 축이 다르다.

### 3-3. 닫기 버튼을 만들지 않는다 (onDismiss 없음)

애초에 `onDismiss`만 열어두는 안을 검토했으나 **성립하지 않는다.** 핸들러를 부르려면
Alert가 버튼을 렌더해야 하고, 그러면 `onClick`이 생겨 `'use client'`가 붙는다. 그러면
**닫을 일이 없는 정적 콜아웃까지 전부** 클라이언트 컴포넌트가 된다.

닫기가 필요한 소비자는 자기 클라이언트 컴포넌트에서 Alert를 감싸고 Button을 children에
넣는다. 이렇게 두면 Alert는 서버 렌더 가능한 채로 남는다.

### 3-4. API

| prop | 설명 |
| --- | --- |
| `colorScheme` | 기본 `primary` |
| `variant` | `subtle`(기본) / `outline` / `solid` |
| `title` | 굵은 첫 줄. `<div>`로 렌더한다 — 문서 안 어느 레벨인지 알 수 없어 `<h*>`를 고를 수 없다 |
| `icon` | 선행 아이콘 슬롯. 기본 아이콘은 없다 (이 라이브러리는 아이콘 세트를 배포하지 않는다) |
| `children` | 본문 |

레이아웃은 `display: flex`, `align-items: flex-start` — 아이콘이 본문 첫 줄에 맞고
여러 줄일 때 세로 가운데로 떠내려가지 않는다.

`asChild`는 넣지 않는다. Alert는 내부에 아이콘/타이틀/본문 래퍼를 갖고 있어 루트만
바꿔도 얻는 게 작다. 필요해지면 그때 연다.

---

## 4. 새 토큰

치수 토큰은 `tokens.css`에 추가한다. 색 토큰은 `--uikit-card-filled-bg` **하나뿐**이고
(§2-1 정정), 라이트/다크 값이 달라 `semantic.css`의 두 블록에 각각 들어간다. 나머지는
전부 기존 시맨틱/스킴 토큰을 읽는다.

```
--uikit-card-radius:   var(--uikit-radius-lg)    /* 8px */
--uikit-card-padding:  var(--uikit-space-4)      /* 16px */
--uikit-card-filled-bg                           /* §2-1 정정 참고 — 유일한 색 토큰,
                                                    라이트/다크 값이 다르므로 semantic.css */
--uikit-alert-radius:  var(--uikit-radius-md)    /* 6px */
--uikit-alert-padding: var(--uikit-space-3)      /* 12px */
--uikit-alert-gap:     var(--uikit-space-3)      /* 아이콘과 본문 사이 */
```

Card가 Alert보다 반경과 여백이 큰 것은 의도다 — Card는 페이지 구조를 이루는 블록이고
Alert는 그 안에 놓이는 경우가 많다. 안쪽 요소의 반경이 더 크면 모서리가 어긋나 보인다.

---

## 5. 서버 렌더

다섯 컴포넌트 전부 훅도 상태도 없다. **`'use client'`를 붙이지 않는다.** Tier 2와 같다.

`asChild`가 서버에서 안전한 것은 `composeRefs`가 합칠 ref가 없을 때 `undefined`를
반환하도록 고친 덕분이다(RSC 스펙). Card 계열이 그 수정의 두 번째 소비자가 된다.

빌드의 `verify-use-client.mjs`가 이걸 자동으로 검사한다 — 트리거가 `forwardRef`
하나뿐이면 통과, `react-server`에 없는 훅을 쓰면 실패.

---

## 6. 상속하는 규약

- `:where()` 특이도 — `.x` 뒤 조건은 전부 감싼다. `:not()` 포함
- 스타일시트마다 `:where(.x) { font-family: var(--uikit-font-family, inherit) }`
- 컴포넌트 CSS에 리터럴 치수 금지, 팔레트 직접 참조 금지
- 소스 순서: variant → state → 예외
- `@layer uikit` 안에 들어간다 (PostCSS 플러그인이 자동 처리)
- **배럴 등록**: 다섯 컴포넌트와 그 props 타입 전부 `src/index.ts`에 올린다. Tier 2에서
  7개가 구현·테스트·리뷰를 다 통과하고도 배럴에 없어 소비자에게 도달하지 못한 적이 있다
- jsdom: `getComputedStyle`은 **진짜 롱핸드에만** 단언한다. `var()`를 담은 숏핸드
  (`padding`, `border`, `border-width`, `border-radius`, `gap`, `background`, `font`,
  `margin`, `outline`, `animation`)는 확장하지 못한다. 롱핸드로 나눠 선언한다
  (Container가 이미 이 처방을 쓴다 — `Container.module.css:10-22`)

  > **정정** — 초안은 이 목록에 `box-shadow`를 넣었다. 틀렸다. `box-shadow`는
  > 숏핸드가 아니다(확장되는 롱핸드가 없다). 따라서 jsdom에서 `var()`를 그대로
  > 보존하고 캐스케이드 승자도 정상적으로 반영한다 — Task 2 구현자가 probe로
  > 반증했고 리뷰어가 독립적으로 재현했다. `box-shadow`는 단언해도 된다.
  >
  > 다만 선언이 하나도 없는 엘리먼트의 `box-shadow` 계산값은 `none`이 아니라
  > **빈 문자열**이다. 그래서 "그림자가 꺼져 있다"를 단언하려면 기준 규칙에
  > `box-shadow: none`을 명시해야 한다. 그러지 않으면 `''`이 나오는데, 이는
  > "스타일시트가 아예 로드되지 않았다"와 구분되지 않는다.
- 포인터 상태(`:hover`/`:active`)는 jsdom에서 검증 불가
- 금지된 테스트 기법: CSS 소스 문자열 정규식 매칭, 손으로 다시 적은 셀렉터를
  `Element.matches()`에 넣기, CSSOM 선언 읽기로 캐스케이드 승자를 대신하기

## 7. 다루지 않는 것

- Accordion / Collapsible, AvatarGroup — 같은 Tier 3 "컨테이너" 그룹이지만 표면과 무관
- Card의 `interactive` / `overflow: hidden` / `radius` prop (§2-4)
- Alert의 닫기 버튼과 `onDismiss` (§3-3), 기본 아이콘 세트
- `Section` — 전폭 배경 + 세로 리듬. 로드맵에 없는 신규라 별도 판단이 필요하다
