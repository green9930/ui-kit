# RSC 클라이언트 경계 — 스펙

**상태**: 결정 완료, 구현 대기
**계기**: 랜딩 앱(Next.js 15 App Router)에 붙이자마자 빌드가 깨졌다

---

## 문제

**ui-kit 컴포넌트를 Server Component에서 렌더하면 빌드가 실패한다.**

~~React의 `react-server` 진입점에는 `forwardRef`가 없어서, 모듈 최상위에서
`forwardRef(...)`를 호출하는 파일을 Server Component가 import하면 터진다.~~

**정정 (2026-08-11, 리뷰에서 반증됨). 위 인과 모델은 틀렸다.**

내가 `react.react-server.js`를 열어보고 `forwardRef` 문자열이 없길래 그렇게 적었는데,
그 파일은 NODE_ENV로 갈라 실제 구현을 재export하는 **얇은 래퍼**다. 진짜 구현
(`cjs/react.react-server.production.js`)은 `exports.forwardRef`를 **한다**. 잘못된
파일을 측정했다.

실제 트리거는 두 가지이고 둘 다 `forwardRef`와 무관하다:

1. **`Slot`이 `ref`를 무조건 붙인다.** `src/utils/Slot.tsx`가 `cloneElement`로
   `ref: composeRefs(...)`를 항상 넘기는데, 이 값은 함수라 절대 null이 아니다. Flight
   서버가 `ref`가 붙은 엘리먼트를 직렬화할 때 던진다 — "Refs cannot be used in Server
   Components". `Icon`은 모든 렌더가 `Slot`을 타므로 항상 걸리고, `asChild`를 쓰면
   어느 컴포넌트든 걸린다.
2. **`react-server` 빌드에 없는 훅.** `useRef`/`useState`/`useEffect`가 없다
   (`useCallback`/`useMemo`/`useId`/`use`는 있다). 실측으로 세어보면 **7개**가 해당한다 —
   `Avatar`, `Checkbox`, `Image`, `Radio`, `Switch`, `Textarea`, 그리고 `useFieldWiring`
   (따라서 이를 import하는 `FormField`도).

즉 **모든 컴포넌트가 터지는 게 아니라 일부만** 터진다 — `Text`·`Heading`·`Badge`·
`Button`·`Input`·`Label`은 Server Component에서 그냥 렌더된다.

**2차 정정 (같은 날, 재리뷰).** 위 정정문에도 오류가 두 개 더 있었다. 훅 목록을
"Textarea와 Checkbox"로 적었으나 실측하면 7개다(위 수정됨). 그리고 아래 범위 절에서
"Slot은 forwardRef를 안 쓴다"고 적었는데 `Slot.tsx:117`이 쓴다. 같은 문서를 두 번
고치면서 두 번 다 세어보지 않고 기억으로 적은 결과다.

**결론(`'use client'`를 27개 전부에 붙인다)은 그대로 유효하다.** 어느 컴포넌트가
`Slot`을 타거나 훅을 쓰게 될지는 앞으로 바뀌고, `asChild`는 소비자가 켜는 것이라
라이브러리가 미리 알 수 없다. 경계를 전부에 두는 편이 안전하고 Radix·MUI도 그렇게
한다. 다만 **근거가 달라졌다.**

ui-kit은 **27개 컴포넌트 전부가 `forwardRef`를 쓰고**, `src`에도 `dist`에도
`'use client'`가 한 줄도 없다.

App Router가 Next.js 기본값이므로 사실상 모든 Next.js 소비자가 첫 사용에서 막힌다.
지금은 소비자가 자기 파일마다 `'use client'`를 붙여 우회해야 하는데, 방향이 거꾸로다 —
클라이언트 경계는 그 경계를 필요로 하는 라이브러리가 선언해야 한다.

---

## 결정

**컴포넌트 파일마다 `'use client'`를 붙인다.**

배럴(`src/index.ts`)에만 붙이는 안은 택하지 않았다. 지금은 `exports` 맵이 `"."`만
열어두어 동작하지만, 서브패스를 열면(esbuild 소비자의 CSS 트리셰이킹 때문에 열자는
논의가 이미 있다) 배럴을 거치지 않는 경로가 생기고 그 경로는 다시 깨진다. 경계를
컴포넌트 단위로 두면 진입 경로와 무관하게 성립한다. Radix·MUI가 쓰는 방식이기도 하다.

### 범위

- `src/components/*/[Name].tsx` 27개
- `src/utils/Slot.tsx` — `forwardRef`를 쓰고(`Slot.tsx:117`), 무엇보다 `cloneElement`로
  `ref`를 무조건 붙이는 실제 크래시 트리거다. 경계 안에 둔다.
- `src/utils/cx.ts` — 순수 함수라 붙이지 않는다. 서버에서 호출해도 안전하다.
- `src/components/FormField/useFieldWiring.ts` — 훅이므로 붙인다.

### 빌드 파이프라인

Rollup은 기본적으로 최상단 지시문을 보존하지 않고 경고를 낸다. **방출된
`dist/**/*.js`에 지시문이 살아남는지 실측으로 확인해야 한다** — 소스에만 있고
`dist`에 없으면 아무 의미가 없다.

## 검증

`'use client'`는 번들러가 지우기 쉬운 종류의 것이라, 소스 확인만으로는 부족하다.
**빌드 후 `dist`를 검사하는 단계를 넣는다** — `@layer uikit` 검증(`scripts/verify-layer-uikit.mjs`)과
같은 성격이고, 같은 이유로 필요하다. 그때도 "플러그인을 지우면 테스트가 실패한다"는
보고가 거짓이었고 실제로는 아무것도 안 막고 있었다.

## 다루지 않는 것

- `forwardRef`를 걷어내고 React 19의 ref-as-prop으로 가는 것 — peer가 `>=18`이라
  React 18 소비자가 깨진다. 별도 결정 사항이다.
- 서버에서 렌더 가능한 순수 표시 컴포넌트를 골라내는 것 — 27개가 전부 `forwardRef`를
  쓰므로 지금은 해당 없다.
