#!/usr/bin/env node
/*
 * `pnpm build`이 끝난 뒤, `dist/index.js`(패키지가 `exports`로 실제 노출하는 유일한
 * 진입점)에서 실제로 도달 가능한 모든 모듈을 그래프로 따라가, forwardRef나
 * client-only 훅(useRef/useState/useEffect)을 쓰는 모듈이 전부 `'use client'`로
 * 시작하는지 확인한다.
 *
 * 왜 소스 경로를 목록으로 들고 있지 않고 매번 다시 그래프를 걷는가 (리뷰 C2에서
 * 지적됨): 이전 버전은 `src`를 globSync로 훑어 "컴포넌트 27개 + Slot + useFieldWiring"
 * 목록을 만들고 그 각각에 대응하는 dist 경로만 열어봤다. 그런데 `preserveModules`가
 * 꺼지면 Rollup/rolldown이 여러 진입점에서 공유되는 모듈을 해시 파일명의 별도 청크로
 * 뽑아내고, 지시문은 그 해시 청크가 아니라 "src 경로에 대응하는 얇은 파사드" 쪽에만
 * 남는다 — 그 파사드는 항상 정확하지만, `dist/index.js`는 그 파사드를 거치지 않고
 * 해시 청크를 직접 import한다(실측 확인, 첫 라운드). 그래서 "src 경로 → dist 경로"
 * 매핑만 검사하는 버전은 **항상 정답인 파일만 보고 있어서** `preserveModules: false`로
 * 되돌려도 exit 0을 냈다 — 정작 `dist/index.js`가 실제로 끌어오는 파일은 검사한 적이
 * 없었다. 이번에는 실제로 `dist/index.js`부터 import 그래프를 따라가면서, 그 그래프
 * 안에서 실제로 발견되는 모듈만 검사한다 — 파사드든 해시 청크든 상관없이, 실제로
 * 로드되는 파일이 곧 검사 대상이다.
 *
 * 트리거 판정 기준(스펙 정정본, 2026-08-11 커밋 1d5ded8): forwardRef 자체는 더 이상
 * "없어서 터지는" 원인이 아니다(react-server 빌드에도 있다 — 실측 오류였다). 그래도
 * 이 코드베이스의 컴포넌트는 하나도 빠짐없이 forwardRef로 정의되어 있고, useFieldWiring은
 * react-server 빌드에 없는 useEffect를 쓴다 — 그래서 "react에서 forwardRef/useRef/
 * useState/useEffect를 import하는가"는 여전히 "이 모듈이 경계 안에 있어야 하는
 * 컴포넌트/훅인가"를 안정적으로 식별하는 구조적 신호다.
 *
 * Slot 예외를 파일 경로로 하드코딩했던 버전은 리뷰(Fix round 1, I1/I2)에서 두 구멍이
 * 드러났다: (1) `analyzeModule`이 네 토큰을 하나의 boolean으로 뭉개서, Slot.tsx에
 * useEffect를 추가해도(react-server에 없는 진짜 client-only 훅인데도) 경로만 보고
 * 넘어가 빌드가 그대로 통과했다 — 실측 확인. (2) 경로 하드코딩은 이 파일 하나만
 * 봐줄 뿐이라, Tier 2 레이아웃 컴포넌트(스펙상 지시문 없이 forwardRef만 쓴다)가
 * 추가되는 순간 또 걸린다 — 매번 새 컴포넌트마다 경로를 추가해야 하는 규칙은
 * 규칙이 아니다.
 *
 * 그래서 예외를 "무엇을 가리키는가"가 아니라 "무엇이 참인가"로 바꿨다: 이 모듈이
 * 실제로 촉발한 react 트리거가 forwardRef 하나뿐이고 useRef/useState/useEffect
 * 중 어느 것도 안 쓴다면, 지시문을 요구하지 않는다. forwardRef는 react-server
 * 빌드에 있고(실측 확인) 컴포넌트인지 식별하는 구조적 신호로만 쓰이므로, 그
 * 신호 하나만 걸린 모듈은 애초에 경계를 요구할 근거가 없다 — Slot이 그 성질을
 * 만족해서 빠지는 것이지, "Slot이라서" 빠지는 게 아니다. useRef/useState/useEffect
 * 중 하나라도 같이 걸리면(예: Slot에 useEffect가 생기면, 또는 Textarea처럼 원래도
 * client-only 훅을 쓰면) 이 모듈은 예외 대상에서 즉시 빠지고 지시문을 요구한다.
 * asChild(Slot 경로)는 소비자가 언제든 켤 수 있는 옵션이라 라이브러리가 미리
 * "이 컴포넌트는 안전하다"고 정적으로 보장할 수 없으므로, 이 성질을 만족하지 않는
 * 모듈에는(client-only 훅을 실제로 쓰는 모든 컴포넌트 포함) 스펙의 결정대로 여전히
 * 경계를 둔다.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'
import { init, parse } from 'es-module-lexer'
import { globSync } from 'glob'

const ENTRY = resolvePath('dist/index.js')
const DIRECTIVE_RE = /^['"]use client['"];?$/

// react-server 빌드에 없는(=실행 시점에 진짜 client 경계가 필요한) 훅들. forwardRef는
// 일부러 여기 넣지 않는다 — react-server 빌드에도 있어서(실측 확인) 그 자체로는
// 경계가 필요하다는 증거가 아니고, "이 모듈이 컴포넌트인가"를 알아내는 구조적
// 신호로만 쓴다(아래 REACT_TRIGGER_NAMES 참고).
const CLIENT_ONLY_HOOKS = ['useRef', 'useState', 'useEffect']
const REACT_TRIGGER_NAMES = ['forwardRef', ...CLIENT_ONLY_HOOKS]
const REACT_TRIGGER_RE = new RegExp(`\\b(${REACT_TRIGGER_NAMES.join('|')})\\b`)

if (!existsSync(ENTRY)) {
  console.error(
    '[verify-use-client] dist/index.js를 찾지 못했다 — vite build가 이 스크립트보다 먼저 끝났는지 확인하라.',
  )
  process.exit(1)
}

await init

/** file → 그 파일이 import하는 관련 정보. 그래프 순회 중 한 번만 계산해 재사용한다. */
const moduleCache = new Map()

function analyzeModule(file) {
  if (moduleCache.has(file)) return moduleCache.get(file)

  const source = readFileSync(file, 'utf8')
  const [imports] = parse(source)

  const relativeSpecifiers = []
  // boolean 하나로 뭉개지 않고, 실제로 걸린 토큰 이름을 그대로 들고 있는다 — 그래야
  // "forwardRef만 걸렸는가, 아니면 client-only 훅도 같이 걸렸는가"를 나중에 구분할 수 있다.
  const reactTriggers = new Set()

  for (const imp of imports) {
    const specifier = imp.n
    if (!specifier) continue // 동적 import(`import(expr)`) 등 정적으로 특정 못하는 경우

    if (specifier === 'react') {
      // 이 import 구문 전체 텍스트만 떼어내 검사한다 — 파일 전체를 정규식으로 훑는 게
      // 아니라 es-module-lexer가 구조적으로 찾아낸 import 문 하나로 범위를 좁혔다.
      const statementText = source.slice(imp.ss, imp.se)
      for (const name of REACT_TRIGGER_NAMES) {
        if (new RegExp(`\\b${name}\\b`).test(statementText)) reactTriggers.add(name)
      }
      continue
    }

    if (specifier.startsWith('.') && !specifier.endsWith('.css')) {
      relativeSpecifiers.push(resolvePath(dirname(file), specifier))
    }
  }

  const firstLine = source.split('\n', 1)[0]?.trim() ?? ''
  const hasDirective = DIRECTIVE_RE.test(firstLine)

  // forwardRef 하나만 걸리고 client-only 훅은 하나도 안 걸린 모듈은 지시문을
  // 요구하지 않는다 — 파일 경로가 아니라 이 술어(predicate)가 예외의 유일한 근거다.
  const isForwardRefOnly = reactTriggers.has('forwardRef') && !CLIENT_ONLY_HOOKS.some((h) => reactTriggers.has(h))

  const result = {
    relativeSpecifiers,
    triggersClientBoundary: reactTriggers.size > 0,
    reactTriggers,
    hasDirective,
    isForwardRefOnly,
  }
  moduleCache.set(file, result)
  return result
}

// dist/index.js부터 실제로 도달 가능한 모든 로컬 모듈을 BFS로 수집한다.
const visited = new Set([ENTRY])
const queue = [ENTRY]
while (queue.length > 0) {
  const file = queue.shift()
  const { relativeSpecifiers } = analyzeModule(file)
  for (const next of relativeSpecifiers) {
    if (!visited.has(next)) {
      visited.add(next)
      queue.push(next)
    }
  }
}

const triggering = [...visited].filter((file) => analyzeModule(file).triggersClientBoundary)

/*
 * 최소 기대치는 **소스에서 파생한다**. 예전에는 상수 29("컴포넌트 27 + Slot +
 * useFieldWiring")를 손으로 적어뒀는데, 그 숫자는 두 번 낡았다 — Tier 2에서 34 대
 * 29로, 표면 사이클에서 41 대 29로. 전체 브랜치 리뷰가 실측했듯 41이 정답인 상태에서
 * 바닥이 29면 `dist/index.js`의 import 12줄(표면 5개 + 레이아웃 7개)을 지워도 그대로
 * exit 0이 났다 — 바닥이 지키라고 만들어진 바로 그 결함을 통과시킨 것이다. 손으로
 * 적는 숫자는 컴포넌트가 늘 때마다 같이 낡으므로, 숫자를 고치는 대신 기대치를 만드는
 * 방법을 바꾼다.
 *
 * 파생 규칙: `src`의 모듈(테스트/스토리 제외) 중 react에서 forwardRef/useRef/useState/
 * useEffect를 import하는 것의 개수. 이 스크립트가 dist 쪽에 적용하는 판정 기준과 같은
 * 기준을 소스에 적용한 것이라, "소스에 트리거 모듈이 N개 있으면 dist 그래프에서도
 * N개가 보여야 한다"가 그대로 성립한다. 컴포넌트를 추가하면 바닥이 저절로 따라
 * 올라가고, 트리거를 안 쓰는 컴포넌트를 추가해도 양쪽에서 똑같이 안 세므로 헛
 * 실패하지 않는다.
 *
 * 소스 경로를 다시 들고 오는 것이 파일 맨 위 주석이 경계한 옛 버전으로 돌아가는 게
 * 아니라는 점이 중요하다 — 옛 버전은 "src 경로 → dist 경로"로 **검사 대상을** 골랐다
 * (그래서 항상 정답인 파사드만 열어봤다). 여기서는 검사 대상은 여전히 dist/index.js에서
 * 실제로 도달한 모듈뿐이고, src는 **개수 기대치**를 만드는 데만 쓴다.
 */
const sourceTriggerModules = globSync('src/**/*.{ts,tsx}', {
  ignore: ['src/**/*.test.*', 'src/**/*.stories.*', 'src/**/*.d.ts'],
}).filter((file) => {
  const source = readFileSync(file, 'utf8')
  // es-module-lexer는 dist의 순수 JS에만 쓴다 — 여기는 TSX 소스라 import 구문만
  // 통째로 떠내서 본다(여러 줄에 걸친 import도 잡도록 [\s\S] 사용).
  const reactImports = source.match(/import[\s\S]*?from\s*['"]react['"]/g) ?? []
  return reactImports.some((statement) => REACT_TRIGGER_RE.test(statement))
})

const MIN_EXPECTED_TRIGGERING = sourceTriggerModules.length

if (MIN_EXPECTED_TRIGGERING === 0) {
  console.error(
    '[verify-use-client] src에서 forwardRef/client-only 훅을 쓰는 모듈을 하나도 찾지 못했다 — ' +
      '기대치 파생 자체가 깨졌다(스크립트를 저장소 루트에서 실행했는지 확인하라).',
  )
  process.exit(1)
}

if (triggering.length < MIN_EXPECTED_TRIGGERING) {
  console.error(
    `[verify-use-client] dist/index.js에서 도달 가능한 모듈 중 forwardRef/client-only 훅을 ` +
      `쓰는 게 ${triggering.length}개뿐이다 — src에는 같은 기준으로 ${MIN_EXPECTED_TRIGGERING}개가 ` +
      '있으므로 그만큼은 나와야 한다. 그래프 순회가 dist/index.js의 실제 구조를 놓치고 ' +
      '있는 것으로 보인다(예: 배럴에서 export가 빠져 서브트리에 아예 도달하지 못했거나, ' +
      'import 그래프가 예상보다 얕게 끝났거나).',
  )
  process.exit(1)
}

let failed = false
const exemptedFiles = []
for (const file of triggering) {
  const { hasDirective, isForwardRefOnly } = analyzeModule(file)

  if (isForwardRefOnly) {
    // forwardRef 말고는 아무 client-only 훅도 안 쓴다 — 지시문 없이도 안전하다.
    // 조용히 넘기지 않고 목록에 남겨, 아래에서 이 예외가 여전히 뭔가에 실제로
    // 적용되고 있는지(죽은 규칙이 아닌지) 확인한다.
    exemptedFiles.push(file)
    continue
  }

  if (!hasDirective) {
    failed = true
    const firstLine = readFileSync(file, 'utf8').split('\n', 1)[0]
    console.error(
      `[verify-use-client] ${file}은 dist/index.js에서 실제로 도달 가능하고 forwardRef/` +
        `client-only 훅을 쓰지만 'use client'로 시작하지 않는다 — 첫 줄: ${JSON.stringify(firstLine)}.`,
    )
  }
}

if (exemptedFiles.length === 0) {
  // forwardRef만 걸린 모듈이 하나도 없다는 뜻이다 — Slot.tsx가 새 client-only 훅을
  // 얻어서 더 이상 이 성질을 만족하지 않게 됐거나(예: useEffect 추가), 그래프 순회가
  // Slot.tsx까지 닿지 못했거나. 둘 다 "이 예외가 지금 아무 데도 적용되지 않는다"는
  // 뜻이라 조용히 넘어가지 않고 실패로 처리한다 — 죽은 예외를 죽은 채로 놔두지 않는다.
  failed = true
  console.error(
    '[verify-use-client] forwardRef만 쓰고 client-only 훅은 안 쓰는 모듈이 하나도 없다 — ' +
      'Slot.tsx가 새 client-only 훅(useRef/useState/useEffect)을 얻어서 더 이상 예외 대상이 ' +
      '아니게 됐는지, 혹은 그래프 순회가 Slot.tsx까지 닿지 못하는지 확인하라.',
  )
}

if (failed) {
  console.error(
    '\n[verify-use-client] 클라이언트 경계 검증 실패 — dist/index.js가 실제로 끌어오는 파일 중 ' +
      "일부가 'use client' 없이 방출됐다. rollupOptions.output.preserveModules가 꺼졌는지, " +
      '또는 공유 청크가 다시 생겨 지시문이 파사드에만 남았는지, 혹은 forwardRef만 쓰는 줄 알았던 ' +
      '모듈이 실제로는 client-only 훅도 같이 쓰는지 확인하라. 빌드를 중단한다.',
  )
  process.exit(1)
}

console.log(
  `[verify-use-client] dist/index.js에서 도달 가능한 모듈 ${visited.size}개 중 forwardRef/` +
    `client-only 훅을 쓰는 ${triggering.length}개 중 forwardRef만 쓰는 ${exemptedFiles.length}개를 뺀 ` +
    `${triggering.length - exemptedFiles.length}개 전부가 'use client'로 시작함을 확인했다.`,
)
