#!/usr/bin/env node
/*
 * `pnpm build`이 끝난 뒤, 실제로 배포될 `dist/assets/*.css`가 전부 `@layer uikit`
 * 하나로만 감싸져 있는지 확인한다.
 *
 * 왜 필요한가(리뷰 C2): postcss-layer-uikit.test.js는 PostCSS 플러그인 체인이
 * `@layer uikit`을 만드는 AST를 생성하는지 확인하지만, 그건 "빌드 설정이 맞게
 * 짜여 있다"까지만 증명한다. `vite build`가 실제로 그 설정을 쓰는지, 다른 플러그인
 * (예: cssnano 압축, CSS Modules 로컬라이즈)이 wrap을 깨뜨리지 않는지는 dist를
 * 직접 열어봐야 안다. 이 스크립트가 그 마지막 확인이고, 여기서 실패하면 빌드
 * 자체가 실패해야 한다(`package.json`의 `build` 스크립트에 `&&`로 연결).
 *
 * 문자열 정규식이 아니라 PostCSS 파서로 dist 결과물을 다시 파싱해 AST 구조를
 * 확인한다 — 이 저장소가 이미 두 번 금지한 "정규식으로 CSS 훑기"를 피한다.
 */
import { readFileSync } from 'node:fs'
import { globSync } from 'glob'
import postcss from 'postcss'

const LAYER_NAME = 'uikit'
// RSC 클라이언트 경계 작업에서 rollupOptions.output.preserveModules를 켜면서 CSS 자산이
// 평평한 dist/assets/*.css에서 src 구조를 그대로 미러링하는 dist/assets/**/*.css로
// 옮겨갔다(실측 확인) — 이 glob이 재귀적이지 않으면 파일을 하나도 못 찾아 위의
// "0개 발견" 에러로 잘못 넘어간다.
const files = globSync('dist/assets/**/*.css').sort()

if (files.length === 0) {
  console.error(
    '[verify-layer-uikit] dist/assets/**/*.css를 찾지 못했다 — vite build가 이 스크립트보다 먼저 끝났는지 확인하라.',
  )
  process.exit(1)
}

let failed = false

for (const file of files) {
  const css = readFileSync(file, 'utf8')
  const root = postcss.parse(css, { from: file })
  const nodes = root.nodes

  if (nodes.length === 0) continue // 빈 CSS 파일은 감쌀 것이 없으므로 통과시킨다.

  const ok =
    nodes.length === 1 &&
    nodes[0].type === 'atrule' &&
    nodes[0].name === 'layer' &&
    nodes[0].params === LAYER_NAME

  if (!ok) {
    failed = true
    const first = nodes[0]
    const firstDesc =
      first.type === 'atrule' ? `@${first.name} ${first.params}` : first.type === 'rule' ? first.selector : first.type
    console.error(
      `[verify-layer-uikit] ${file}: 최상위 노드가 정확히 하나의 \`@layer ${LAYER_NAME}\`가 아니다 ` +
        `(최상위 노드 ${nodes.length}개, 첫 노드: ${firstDesc}).`,
    )
  }
}

if (failed) {
  console.error(
    '\n[verify-layer-uikit] 레이어 wrap 검증 실패 — postcss-layer-uikit이 postcss.config.js에서 ' +
      '빠졌거나, alreadyWrapped 가드가 잘못 파일을 건너뛰었거나, 다른 플러그인이 wrap 뒤에 끼어들어 ' +
      '구조를 흐트러뜨린 것으로 보인다. 빌드를 중단한다.',
  )
  process.exit(1)
}

console.log(
  `[verify-layer-uikit] ${files.length}개 파일 전부 \`@layer ${LAYER_NAME}\` 하나로 정확히 감싸져 있음을 확인했다.`,
)
