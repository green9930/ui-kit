# Tier 2 — 레이아웃 스펙

**상태**: 결정 완료, 구현 대기
**선행**: Tier 1 27개 완료, cascade layer, RSC 클라이언트 경계

---

## 1. Tier 1과 무엇이 다른가

Tier 1은 정해진 모양에 variant 몇 개였다. 레이아웃은 **값을 받는다** — `gap`, `align`,
`columns`. `gap`만 해도 간격 토큰이 12개라, `.stack:where([data-gap='4'])` 식으로
CSS 규칙을 값마다 만들면 prop 하나당 12개씩 늘어난다.

### 값 전달: 토큰 키 + 인라인 커스텀 프로퍼티

```jsx
<Stack gap={4} />
```
```
style={{ '--uikit-stack-gap': 'var(--uikit-space-4)' }}
```
```css
.stack { gap: var(--uikit-stack-gap, 0); }
```

`gap`은 `4`처럼 **토큰 키만** 받는다. 자유 값(`"1.5rem"`)은 받지 않는다 — 받는 순간
디자인 시스템 밖 값이 상시로 새고 토큰을 만든 이유가 희미해진다. 타입으로 막는다.

**인라인 스타일이 소비자 오버라이드를 이기지 않는다.** 인라인으로 넣는 것은
`gap` 자체가 아니라 **커스텀 프로퍼티 선언**이고, 실제 `gap` 선언은 스타일시트에
(0,1,0)으로 남는다. 그래서 소비자의 `.my-stack { gap: 2rem }`이나 Tailwind `gap-8`이
그대로 이긴다. 3층 커스터마이즈 계약이 유지된다.

`0`과 `undefined`를 구분해야 한다. `gap={0}`은 `--uikit-space-0`이고, 미지정은 변수를
아예 선언하지 않아 CSS 폴백으로 떨어진다.

### 반응형 prop은 열지 않는다

`direction={{ base: 'column', md: 'row' }}`는 만들지 않는다. breakpoint마다 변수를
심는 미디어 쿼리를 prop × breakpoint 수만큼 미리 깔아야 하고, API도 커진다.

소비자는 이미 있는 breakpoint 토큰으로 직접 처리한다. README에 예시를 싣는다:

```css
@media (min-width: 768px) { .my-hero { flex-direction: row } }
```

---

## 2. 서버 렌더 가능하게 만든다

레이아웃은 훅도 상태도 없다. `'use client'`를 붙이지 않아 **Server Component에서 그대로
렌더된다.** 페이지 껍데기·컨테이너는 서버에서 쓰이는 게 정상이라 가치가 크다.

### 걸림돌: `Slot`이 `ref`를 무조건 붙인다

`asChild`는 레이아웃에서 특히 값지다 — `<Stack asChild><ul>`, `<Container asChild><main>`.
시맨틱 태그를 고를 수 있어야 한다. 그런데 `Slot`은 `cloneElement`로 `ref`를 항상
넘기고, 그 값이 함수라 절대 null이 아니라서 Flight 서버가 던진다.

**`composeRefs`가 합칠 ref가 하나도 없으면 `undefined`를 반환하게 바꾼다.** React의
`cloneElement`는 `config.ref !== undefined`일 때만 ref를 덮어쓰므로, `undefined`를
넘기면 자식의 원래 ref(서버에서는 null)가 유지되고 직렬화가 통과한다.

Server Component에는 ref 자체가 존재하지 않으므로 이 경로에서 잃는 기능이 없다.
클라이언트에서는 ref가 하나라도 있으면 지금과 동일하게 합성된다.

이에 따라 **`src/utils/Slot.tsx`의 `'use client'`도 뗀다.** `Slot`은 `useCallback`만
쓰는데 그건 `react-server` 빌드에 있다. `Slot`을 import하는 Tier 1 컴포넌트 5개는 각자
`'use client'`를 갖고 있으므로 영향받지 않는다.

**회귀 위험이 크다.** `Slot`은 27개 전부가 지나는 지점이고, ref 합성은 Task 0에서 한 번
구조를 바꾼 곳이다. 기존 ref 합성 동작이 하나도 안 바뀌었음을 테스트로 못 박는다.

---

## 3. 만드는 것

로드맵의 9개 중 **7개를 만들고 2개는 만들지 않는다.**

| 컴포넌트 | props |
| --- | --- |
| **Stack** | `direction`(row/column, 기본 column), `gap`, `align`, `justify`, `wrap`, `asChild` |
| **Grid** | `columns`(숫자 또는 `'auto-fill'`), `gap`, `columnGap`, `rowGap`, `minItemWidth`, `align`, `justify`, `asChild` |
| **Container** | `size`(sm/md/lg/xl/full), `padding`, `centered`(기본 참), `asChild` |
| **Center** | `inline`, `asChild` |
| **Spacer** | `size`(미지정이면 `flex: 1`로 남은 공간 차지), `axis` |
| **ScrollArea** | `axis`(vertical/horizontal/both), `maxHeight`, `hideScrollbar` |
| **Sticky** | `position`(top/bottom), `offset`, `zIndex` |

### 만들지 않는 것과 그 이유

**Box** — 만들지 않는다. 값 없이 그냥 `<div>`면 존재 이유가 없고, `padding`·`margin`·
`bg` 같은 스타일 prop을 열면 그건 Chakra식 스타일 prop 시스템이라 이 라이브러리의
"CSS는 CSS Modules로, 커스터마이즈는 className으로" 전제와 정면으로 부딪힌다. 소비자는
`<div className="...">`를 쓰면 된다.

**Flex** — 만들지 않는다. `Stack`이 `direction`을 받으므로 `Flex`는 이름만 다른 같은
것이다. `VStack`/`HStack`도 만들지 않는다 — `<Stack direction="row">`로 충분하고,
별칭이 셋이면 어느 걸 쓸지가 매번 선택지가 된다.

### Container의 `size`

새 토큰이 필요하다. `--uikit-container-{sm,md,lg,xl}`을 `tokens.css`에 올린다:
640 / 768 / 1024 / 1280px — breakpoint와 같은 값이다. `full`은 `max-width: none`.

---

## 4. 상속하는 규약

- `:where()` 특이도 — `.x` 뒤 조건은 전부 감싼다. `:not()` 포함
- 스타일시트마다 `:where(.x) { font-family: var(--uikit-font-family, inherit) }`
- 컴포넌트 CSS에 리터럴 치수 금지, 팔레트 직접 참조 금지
- 컴포넌트끼리 import 금지 (Tier 2는 Tier 1을 참조할 일이 없다)
- 소스 순서: size → variant → state → disabled → 예외
- `@layer uikit` 안에 들어간다 (PostCSS 플러그인이 자동 처리)

## 5. 다루지 않는 것

- `Resizable`/`SplitPane` — 포인터 드래그 상태가 필요해 성격이 Tier 3에 가깝다
- 반응형 prop
- `Box`, `Flex`, `VStack`/`HStack` (§3 참고)
