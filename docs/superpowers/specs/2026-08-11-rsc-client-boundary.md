# RSC 클라이언트 경계 — 스펙

**상태**: 결정 완료, 구현 대기
**계기**: 랜딩 앱(Next.js 15 App Router)에 붙이자마자 빌드가 깨졌다

---

## 문제

**ui-kit 컴포넌트를 Server Component에서 렌더하면 빌드가 실패한다.**

React 패키지의 `exports`는 `react-server` 조건에 별도 진입점을 둔다:

```
"exports": { ".": { "react-server": "./react.react-server.js", "default": "./index.js" } }
```

그리고 **그 진입점에는 `forwardRef`가 없다** (실측 확인). 모듈 최상위에서
`forwardRef(...)`를 호출하는 파일을 Server Component가 import하면 그 지점에서 터진다.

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
- `src/utils/Slot.tsx` — `forwardRef`는 안 쓰지만 `cloneElement`·ref 합성을 하고
  컴포넌트에서만 쓰인다. 경계 안에 두는 편이 일관적이다.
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
