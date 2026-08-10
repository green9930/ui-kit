# ui-kit CSS를 cascade layer에 넣는다 — 스펙

**상태**: 결정 완료, 구현 대기
**계기**: envector-cloud(Next.js 15 + Tailwind v4)에 붙이려다 발견

---

## 문제

**Tailwind v4 소비자에게 `className` 오버라이드가 통째로 무시된다.**

```jsx
<Button className="bg-red-500">  // 배경이 안 바뀐다
```

원인은 특이도가 아니라 **cascade layer**다. Tailwind v4는 유틸리티를 `@layer utilities`에
넣는데(envector-cloud `globals.css:5`), CSS 명세상 **레이어에 없는 스타일이 레이어에 있는
스타일을 항상 이긴다** — 특이도와 소스 순서에 무관하게. ui-kit CSS는 레이어가 없으므로
무조건 이긴다.

이게 뼈아픈 이유는 ui-kit의 3층 커스터마이즈 중 **Layer 2(className 병합)가 통째로
무력화**되기 때문이다. `:where()`로 특이도를 (0,1,0)에 고정하느라 들인 공이 — Foundation
사이클에서 전체 재작업을 냈고 이후 모든 리뷰의 체크 항목이었던 그 규칙이 — Tailwind v4
소비자에게는 아무 의미가 없다. 특이도 싸움에 도달하기 전에 레이어에서 진다.

### 실측 (headless Chrome)

| 구성 | 결과 |
| --- | --- |
| Tailwind v4 (현재) | **ui-kit 승** — 오버라이드 실패 |
| ui-kit을 `@layer uikit`에, utilities를 뒤에 선언 | Tailwind 승 ✅ |
| 레이어 없이 Tailwind가 나중에 로드 (v3 방식) | Tailwind 승 ✅ |

즉 Tailwind **v3**에서는 우연히 동작하고 있었다. v4의 레이어 도입이 계약을 깼다.

---

## 결정

**ui-kit이 자기 CSS를 `@layer uikit`으로 감싸서 배포한다.**

소비자가 감싸게 하는 안은 택하지 않았다. 지금 CSS는 JS가 자동으로 import하므로(소비자가
CSS를 직접 import하지 않는다는 것이 설계 전제였다) 소비자에게는 `@import ... layer()`를
쓸 지점 자체가 없다. 그 전제를 버리느니 라이브러리가 책임지는 편이 낫다.

### 소비자가 선언해야 하는 순서

```css
@layer theme, base, uikit, utilities;
```

실측으로 이 순서에서 양쪽이 다 성립한다:

| | 결과 |
| --- | --- |
| ui-kit 기본값 vs Tailwind preflight(`layer(base)`) | **ui-kit 승** — 버튼이 리셋에 뭉개지지 않는다 |
| ui-kit vs Tailwind 유틸리티(`layer(utilities)`) | **Tailwind 승** — 오버라이드가 동작한다 |

선언하지 않으면 레이어 우선순위는 **최초 등장 순서**로 정해지고, ui-kit CSS는 JS import를
통해 주입되므로 번들러에 따라 순서가 갈린다. 그래서 이 선언은 README의 필수 항목이다.

---

## 감수하는 대가

**레이어를 쓰지 않는 소비자의 전역 리셋이 ui-kit을 이긴다.**

```css
button { background: transparent; border-radius: 0; }  /* 레이어 없음, (0,0,1) */
```

실측: 이 리셋 하나로 ui-kit 버튼의 배경과 반경이 사라진다. 레이어가 없던 지금은 ui-kit이
이겼다.

그럼에도 감수하는 이유:

- Tailwind v4는 preflight를 `layer(base)`에 넣으므로 이 조합에서는 발생하지 않는다. 문제가
  되는 건 무레이어로 전역 엘리먼트 리셋을 직접 쓴 소비자뿐이다.
- 그 소비자는 `button {}`을 명시적으로 쓴 것이므로 이기는 게 의도에 가깝다.
- 반대쪽 손해가 더 크다. 지금은 **Tailwind v4 소비자 전체**가 오버라이드를 못 한다.

### `font-family` 예외는 의미가 바뀐다

각 스타일시트의 `:where(.x) { font-family: ... }`는 특이도를 (0,0,0)으로 낮춰 소비자의
`button { font-family }`에 양보하려던 것이었다. 레이어 안에서는 **모든 무레이어 소비자
CSS가 이미 이기므로** 이 장치의 원래 목적은 레이어가 대신 달성한다.

그래도 **제거하지 않는다.** 레이어 *내부*에서는 여전히 특이도 규칙이 그대로 작동하므로,
소비자가 ui-kit과 같은 레이어에 스타일을 넣는 경우(예: `@layer uikit { ... }`로 확장)
이 예외가 계속 의미를 갖는다. 제거하면 그 경로가 닫힌다.

---

## 범위

- `src/styles/*.css` 전부 — 토큰, 팔레트, 시맨틱, 스킴, 리셋
- 컴포넌트 CSS Modules 27개 전부
- 두 층이 **같은 레이어**에 들어가야 한다. 나누면 토큰과 컴포넌트 사이에 새 우선순위가
  생겨서 지금 성립하는 소스 순서 규약이 깨진다.

## 다루지 않는 것

- 레이어 이름을 소비자가 바꾸게 하는 것 — 이름이 API가 되면 영원히 지원해야 한다.
  필요해지면 그때 연다.
- 서브레이어(`@layer uikit.tokens`, `uikit.components`) — 지금 나눌 이유가 없다.
