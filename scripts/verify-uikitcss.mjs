#!/usr/bin/env node
/*
 * `pnpm build`이 끝난 뒤, dist가 방출한 CSS 클래스명이 "소비자의 번들러가 실제로
 * 처리한 뒤에도" 그대로 남아 있는지 확인한다.
 *
 * 왜 필요한가(리뷰 C1): rollupOptions.output.preserveModules를 켜면서 CSS 모듈
 * 자산도 src 구조를 그대로 미러링해 방출되어 파일명이 원본 그대로 `*.module.css`로
 * 끝났었다. Vite·webpack 같은 소비자 쪽 번들러는 파일명이 `.module.css`로 끝나면
 * CSS Modules로 인식해 클래스명을 자기 규칙대로 다시 스코프하는데, 이 dist의 JS는
 * 이미 postcss-modules가 빌드 타임에 확정한 해시 클래스명을 문자열로 박아 놓았다 —
 * 그래서 소비자가 다시 스코프하면 JS의 클래스명과 CSS의 selector가 더는 대응하지
 * 않아 스타일이 통째로 사라진다(실측: Next.js 소비자에서 적용된 클래스 16개 중
 * CSS에 정의된 게 0개). `.uikitcss.css`로 이름을 바꿔 회피했지만, **이 문제는 dist
 * 자체만 열어봐서는 절대 못 잡는다** — dist가 방출한 CSS의 내용은 파일명을 바꾸기
 * 전이나 후나 완전히 동일하고(postcss-modules가 이미 확정해 놓은 selector 문자열은
 * 그대로다), 파일명이 소비자의 번들러에게 어떤 의미로 읽히는지는 오직 *다른* 번들러가
 * 그 파일을 실제로 처리해봐야 드러난다. 그래서 이 스크립트는 dist를 읽는 게 아니라,
 * dist를 실제로 "소비"하는 두 번째 Vite 빌드를 한 번 더 돌려 그 결과물을 검사한다
 * (리뷰가 제안한 "tarball + 최소 번들러 실행" 중 번들러 실행 부분 — tarball로 싸는
 * 절차 자체는 이 버그의 원인이 아니라서 생략했다: 문제는 순수하게 파일명 패턴이 CSS
 * Modules 감지를 트리거하느냐이고, 그건 node_modules를 거치든 상대 경로든 똑같다).
 *
 * `verify-layer-uikit.mjs`·`verify-use-client.mjs`와 같은 성격이고 같은 이유로
 * 필요하다: 소스나 dist 자체가 "의도대로 보인다"는 소비자가 실제로 받는 결과가
 * 맞다는 뜻이 아니다. 이번이 그 교훈이 세 번째로 재발한 사례다.
 */
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { globSync } from 'glob'
import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'
import { build } from 'vite'

const DIST_INDEX = resolve('dist/index.js')

if (!existsSync(DIST_INDEX)) {
  console.error(
    '[verify-uikitcss] dist/index.js를 찾지 못했다 — vite build가 이 스크립트보다 먼저 끝났는지 확인하라.',
  )
  process.exit(1)
}

/** CSS 텍스트에서 `.className` selector를 구조적으로 뽑아낸다 — 정규식으로 CSS 텍스트를
 * 훑지 않고 postcss로 파싱한 뒤 postcss-selector-parser로 selector AST를 순회한다
 * (이 저장소가 이미 두 번 금지한 "정규식으로 CSS 훑기"를 피한다). */
function extractClassNames(cssText, fromFile) {
  const classes = new Set()
  const root = postcss.parse(cssText, { from: fromFile })
  root.walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.walkClasses((classNode) => {
        classes.add(classNode.value)
      })
    }).processSync(rule.selector)
  })
  return classes
}

// 1단계: dist 자신이 방출한 CSS에서 "ui-kit이 정의한 클래스" 전체를 원본으로 모은다.
// (JS에 박힌 해시 클래스명 문자열은 항상 co-emit되는 CSS의 selector와 동일하다 —
// postcss-modules가 그 둘을 같은 빌드 스텝에서 함께 확정하므로.)
const distCssFiles = globSync('dist/assets/**/*.css').sort()
if (distCssFiles.length === 0) {
  console.error('[verify-uikitcss] dist/assets/**/*.css를 찾지 못했다.')
  process.exit(1)
}
const originalClasses = new Set()
for (const file of distCssFiles) {
  for (const cls of extractClassNames(readFileSync(file, 'utf8'), file)) {
    originalClasses.add(cls)
  }
}

// 2단계: dist/index.js 하나만 import하는 가짜 소비자 앱을 실제 Vite로 한 번 더
// 빌드한다 — 진입점을 파일로 안 만들고 가상 모듈로 준다(디스크에 스크래치 파일을
// 안 남긴다). root는 이 저장소 루트로 둬서 react 등이 기존 node_modules에서 정상
// 해석되게 하되, css.postcss를 빈 플러그인 배열로 덮어써 이 저장소의 커스텀
// postcss.config.js(레이어 wrap 등)가 끼어들지 않게 한다 — 실제 소비자는 그런
// 설정이 없으므로, Vite의 기본 CSS Modules 감지 동작만 순수하게 확인해야 한다.
const VIRTUAL_ENTRY = 'virtual:uikit-verify-uikitcss-entry'
const RESOLVED_VIRTUAL_ENTRY = `\0${VIRTUAL_ENTRY}`
const scratchOutDir = mkdtempSync(join(tmpdir(), 'uikit-verify-uikitcss-'))

let scratchClasses = new Set()
try {
  await build({
    configFile: false,
    root: process.cwd(),
    logLevel: 'error',
    css: { postcss: { plugins: [] } },
    plugins: [
      {
        name: 'uikit-verify-uikitcss-entry',
        resolveId(id) {
          if (id === VIRTUAL_ENTRY) return RESOLVED_VIRTUAL_ENTRY
        },
        load(id) {
          if (id === RESOLVED_VIRTUAL_ENTRY) {
            // 그냥 `import '<path>'`로는 안 된다: package.json의 `sideEffects: ["*.css"]`
            // 때문에 .js 파일들은 side-effect가 없다고 선언돼 있고, 아무도 named export를
            // 쓰지 않으면 Rollup이 "쓰이지 않는 non-lib 앱 빌드"로 보고 전체를 트리셰이킹해
            // 지워버린다(실측 확인 — CSS는 물론 JS도 0바이트가 됨). namespace 객체를
            // globalThis에 대입해 모든 named export를 실제로 "쓰는" 상태로 만든다.
            return `import * as uikit from ${JSON.stringify(DIST_INDEX)};\nglobalThis.__uikit_verify__ = uikit;\n`
          }
        },
      },
    ],
    build: {
      outDir: scratchOutDir,
      emptyOutDir: true,
      write: true,
      minify: false,
      rollupOptions: { input: VIRTUAL_ENTRY },
    },
  })

  const scratchCssFiles = globSync('**/*.css', { cwd: scratchOutDir }).map((f) =>
    join(scratchOutDir, f),
  )
  if (scratchCssFiles.length === 0) {
    console.error(
      '[verify-uikitcss] 가짜 소비자 빌드가 CSS를 하나도 방출하지 않았다 — 진입점이 CSS를 안 끌어왔거나 빌드 자체가 실패한 것으로 보인다.',
    )
    process.exit(1)
  }
  for (const file of scratchCssFiles) {
    for (const cls of extractClassNames(readFileSync(file, 'utf8'), file)) {
      scratchClasses.add(cls)
    }
  }
} finally {
  rmSync(scratchOutDir, { recursive: true, force: true })
}

const missing = [...originalClasses].filter((cls) => !scratchClasses.has(cls))

if (missing.length > 0) {
  console.error(
    `[verify-uikitcss] ui-kit이 정의한 클래스 ${originalClasses.size}개 중 ${missing.length}개가 ` +
      `가짜 소비자의 Vite 빌드가 방출한 CSS에는 없다 — 소비자 쪽 번들러가 CSS를 다시 스코프해서 ` +
      `JS에 박힌 클래스명과 더는 대응하지 않는 것으로 보인다 (예: ${missing.slice(0, 5).join(', ')}).`,
  )
  console.error(
    '\n[verify-uikitcss] CSS 클래스명 회귀 검증 실패 — vite.config.ts의 assetFileNames가 ' +
      '`.module.css`로 끝나는 이름을 다시 방출하고 있는지 확인하라(다운스트림 번들러가 그 ' +
      '패턴을 CSS Modules로 오인식한다). 빌드를 중단한다.',
  )
  process.exit(1)
}

console.log(
  `[verify-uikitcss] ui-kit이 정의한 클래스 ${originalClasses.size}개 전부가 가짜 소비자의 ` +
    'Vite 빌드가 방출한 CSS에도 그대로 존재함을 확인했다.',
)
