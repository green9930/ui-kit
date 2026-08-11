#!/usr/bin/env node
/*
 * `pnpm build`이 끝난 뒤, 클라이언트 경계에 있어야 하는 dist 이하의 모든 .js 파일이
 * 실제로 `'use client'` 지시문으로 시작하는지 확인한다.
 *
 * 왜 필요한가(스펙: docs/superpowers/specs/2026-08-11-rsc-client-boundary.md):
 * Rollup은 기본적으로 최상단 지시문을 보존하지 않고, 같은 모듈을 여러 진입점이
 * import하면 그 모듈을 해시 파일명의 공유 청크로 뽑아낸다 — 이때 지시문은 그
 * 청크를 가리키는 "진입점 파사드"에만 남고, forwardRef를 실제로 호출하는 공유
 * 청크에는 남지 않는다(실측 확인: preserveModules 없이 빌드했을 때
 * `dist/index.js`가 직접 import하는 `dist/Button-<hash>.js` 같은 청크에
 * `'use client'`가 전혀 없었다). 그래서 `vite.config.ts`에
 * `rollupOptions.output.preserveModules: true`를 켰는데, 이 스크립트는 그 설정이
 * 앞으로도 계속 유효한지 — 또는 누군가 나중에 이 설정을 건드려 다시 깨뜨리는지 —
 * 소스가 아니라 실제로 배포되는 `dist`를 열어 확인한다.
 *
 * `verify-layer-uikit.mjs`와 같은 성격이고 같은 이유로 필요하다: "소스에 지시문을
 * 붙였다"는 "소비자가 받는 파일에 지시문이 있다"를 증명하지 않는다. 그때도
 * "플러그인을 지우면 테스트가 실패한다"는 보고가 거짓이었고 실제로는 아무것도
 * 막고 있지 않았다 — 이 스크립트가 그 재발을 막는다.
 *
 * 검사 대상은 스펙이 정한 경계와 정확히 같다: 컴포넌트 27개, Slot.tsx,
 * useFieldWiring.ts. cx.ts는 순수 함수라 스펙에서 명시적으로 제외했으므로 여기서도
 * 검사하지 않는다. 대상 목록은 하드코딩하지 않고 `src`를 다시 globSync로 훑어
 * 만든다 — 컴포넌트가 늘어나도 이 스크립트를 따로 갱신할 필요가 없게.
 */
import { existsSync, readFileSync } from 'node:fs'
import { extname, relative } from 'node:path'
import { globSync } from 'glob'

const DIRECTIVE_RE = /^['"]use client['"];?$/

/** src 경로(.ts/.tsx) → 대응하는 dist 경로(.js) */
function toDistPath(srcFile) {
  const withoutExt = srcFile.slice(0, srcFile.length - extname(srcFile).length)
  return `dist/${relative('src', withoutExt)}.js`
}

const componentSrcFiles = globSync('src/components/*/[A-Z]*.tsx', {
  ignore: ['src/**/*.test.*', 'src/**/*.stories.*'],
})

const targets = [
  ...componentSrcFiles,
  'src/utils/Slot.tsx',
  'src/components/FormField/useFieldWiring.ts',
].map((srcFile) => ({ srcFile, distFile: toDistPath(srcFile) }))

if (targets.length < 27 + 2) {
  console.error(
    `[verify-use-client] 대상이 ${targets.length}개뿐이다 — 최소 29개(컴포넌트 27개 + ` +
      'Slot.tsx + useFieldWiring.ts)를 기대했다. globSync 패턴이 컴포넌트 디렉터리 구조와 ' +
      '어긋난 것으로 보인다.',
  )
  process.exit(1)
}

let failed = false

for (const { srcFile, distFile } of targets) {
  if (!existsSync(distFile)) {
    failed = true
    console.error(
      `[verify-use-client] ${distFile}를 찾지 못했다 (원본: ${srcFile}) — vite build가 이 ` +
        '스크립트보다 먼저 끝났는지, 청크 파일명 규칙이 바뀌지 않았는지 확인하라.',
    )
    continue
  }

  const content = readFileSync(distFile, 'utf8')
  const firstLine = content.split('\n', 1)[0]?.trim() ?? ''

  if (!DIRECTIVE_RE.test(firstLine)) {
    failed = true
    console.error(
      `[verify-use-client] ${distFile} (원본: ${srcFile})의 첫 줄이 'use client' 지시문이 아니다 ` +
        `— 첫 줄: ${JSON.stringify(firstLine)}.`,
    )
  }
}

if (failed) {
  console.error(
    '\n[verify-use-client] 클라이언트 경계 검증 실패 — 소스에는 \'use client\'가 있어도 ' +
      'Rollup이 번들링 과정에서 지시문을 지웠거나 다른 청크로 옮긴 것으로 보인다 ' +
      '(rollupOptions.output.preserveModules가 꺼졌는지 확인하라). 빌드를 중단한다.',
  )
  process.exit(1)
}

console.log(
  `[verify-use-client] ${targets.length}개 파일 전부 dist에서 'use client'로 시작함을 확인했다.`,
)
