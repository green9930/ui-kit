import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import postcss from 'postcss'
import globalData from '@csstools/postcss-global-data'
import customMedia from 'postcss-custom-media'
import layerUikit, { postcssUnwrapLayerUikit } from './postcss-layer-uikit.js'
import postcssConfig from './postcss.config.js'

/*
 * jsdom은 `@layer`를 파싱은 한다(`CSSLayerBlockRule`로 노출되고 안의 규칙도
 * `cssRules`에서 보인다 — 진짜 미지의 at-rule은 통째로 드롭되어 `cssRules.length === 0`
 * 이 되는 것과 다르다). 다만 그 안의 규칙을 style resolution 단계에서 캐스케이드에
 * 반영하지는 않는다 — "파싱은 되는데 적용은 안 된다". 그래서 "레이어가 없으면 소비자
 * CSS가 이긴다"는 런타임 캐스케이드 결과 자체는 이 테스트로 확인할 수 없다 — 그건
 * 헤드리스/실제 Chrome으로 확인했다(리포트 참고). 이 테스트가 증명하는 것은 그보다
 * 좁고, 세 갈래다:
 *
 * 1) `vite build`가 실제로 쓰는 wrap 플러그인이 ui-kit CSS를 실제로 `@layer uikit`
 *    으로 감싸는 AST를 만들어내는가 (테스트 1~3).
 * 2) `postcss.config.js`가 지금(vitest 아래) 실제로 export하는 플러그인 배열을 그대로
 *    통과시키면, wrap과 뒤따르는 unwrap이 서로를 정확히 상쇄해 최종 출력이 "레이어를
 *    아예 쓰지 않은 경우"와 바이트 단위로 같은가 (테스트 4) — 이게 성립해야 vitest의
 *    기존 컴포넌트 테스트들이 확인하는 캐스케이드 결과가 프로덕션과 같다고 말할 수
 *    있다.
 * 3) `layerUikit()`이 plugins 배열에서 빠지면(wrap이 실행되지 않으면) 그 사실이 조용히
 *    넘어가지 않고 실제로 에러로 드러나는가 (테스트 5). 이전 라운드의 구멍은 정확히
 *    이 지점이었다 — vitest에서 wrap 자체를 건너뛰었기 때문에, wrap이 규칙을
 *    빠뜨리거나 plugins 배열에서 아예 삭제돼도 501개 테스트가 전부 그대로 초록불이었다
 *    (리뷰에서 실제로 지워보고 확인함). 지금은 wrap을 vitest에서도 항상 실행하고
 *    unwrap이 그 결과 모양을 기대하므로, wrap이 사라지면 unwrap이 에러를 던진다.
 *
 * 문자열에 `@layer uikit`이 등장하는지 정규식으로 훑는 방식은 쓰지 않는다(이 저장소가
 * 이미 두 번 금지한 방식이다) — 전부 PostCSS 자신의 파서로 결과를 다시 파싱해 트리
 * 구조(노드 타입/이름/인자)를 단언하거나, 최종 CSS 문자열 자체를 통째로 비교한다.
 */

const here = resolve(process.cwd())
const buttonCssPath = resolve(here, 'src/components/Button/Button.module.css')
const tokensCssPath = resolve(here, 'src/styles/tokens.css')

const basePlugins = () => [
  globalData({ files: ['./src/styles/media.css'] }),
  customMedia(),
]

const productionWrapOnlyPlugins = [...basePlugins(), layerUikit({ projectRoot: here })]

async function runWrapOnly(source) {
  const result = await postcss(productionWrapOnlyPlugins).process(source, { from: undefined }).async()
  return result.root
}

describe('postcss-layer-uikit: wrap이 만드는 AST', () => {
  it('컴포넌트 CSS Modules 파일 전체를 `@layer uikit` 하나로 감싼다', async () => {
    const source = readFileSync(buttonCssPath, 'utf8')
    const root = await runWrapOnly(source)

    // 최상위 노드가 정확히 하나뿐이어야 하고, 그게 `@layer uikit`이어야 한다.
    expect(root.nodes).toHaveLength(1)
    const [layer] = root.nodes
    expect(layer.type).toBe('atrule')
    expect(layer.name).toBe('layer')
    expect(layer.params).toBe('uikit')

    // 원래 파일의 규칙(.button 클래스, @keyframes 등)이 감싸지는 과정에서
    // 사라지거나 순서가 바뀌지 않고 레이어 안으로 그대로 옮겨졌는지 확인한다.
    const innerSelectors = layer.nodes
      .filter((node) => node.type === 'rule')
      .map((node) => node.selector)
    expect(innerSelectors[0]).toContain('.button')
    expect(
      layer.nodes.some((node) => node.type === 'atrule' && node.name === 'keyframes'),
    ).toBe(true)
  })

  it('tokens.css의 leading @import 4개에 layer(uikit)을 붙이고, 나머지는 뒤따르는 @layer uikit 하나로 감싼다', async () => {
    const source = readFileSync(tokensCssPath, 'utf8')
    const root = await runWrapOnly(source)

    const imports = root.nodes.filter((node) => node.type === 'atrule' && node.name === 'import')
    expect(imports).toHaveLength(4)
    for (const importNode of imports) {
      expect(importNode.params.endsWith('layer(uikit)')).toBe(true)
    }

    // @import 뒤에는 정확히 하나의 `@layer uikit` 블록만 남는다 — 토큰 자체의 :root
    // 블록과 prefers-reduced-motion 미디어쿼리가 그 안에 들어간다.
    const rest = root.nodes.filter((node) => !(node.type === 'atrule' && node.name === 'import'))
    expect(rest).toHaveLength(1)
    expect(rest[0].type).toBe('atrule')
    expect(rest[0].name).toBe('layer')
    expect(rest[0].params).toBe('uikit')
  })

  it('이미 layer(uikit)로 표시된 @import는 다시 감싸지 않는다(방어적 가드)', async () => {
    const source = `@import './a.css' layer(uikit);\n.foo { color: red; }\n`
    const root = await runWrapOnly(source)
    const importNode = root.nodes[0]
    // 이미 layer(...)가 있으므로 추가로 layer(uikit)를 덧붙이지 않는다(중복 방지).
    expect(importNode.params).toBe("'./a.css' layer(uikit)")
  })
})

describe('postcss-layer-uikit: vitest 아래에서의 wrap→unwrap 라운드트립', () => {
  it('postcss.config.js의 실제 plugins 배열을 통과한 출력이, 레이어를 전혀 쓰지 않은 출력과 바이트 단위로 같다', async () => {
    const source = readFileSync(buttonCssPath, 'utf8')

    // 이 테스트 파일 자체가 vitest로 실행되므로 process.env.VITEST가 이미 켜져 있다 —
    // postcssConfig.plugins는 지금 [globalData, customMedia, layerUikit, unwrap]이다.
    const withLayerRoundTrip = await postcss(postcssConfig.plugins)
      .process(source, { from: buttonCssPath })
      .async()

    const withoutLayerAtAll = await postcss(basePlugins())
      .process(source, { from: buttonCssPath })
      .async()

    expect(process.env.VITEST).toBeTruthy()
    expect(withLayerRoundTrip.css).toBe(withoutLayerAtAll.css)
  })

  it('layerUikit()이 plugins 배열에서 빠지면 unwrap이 조용히 넘어가지 않고 에러를 던진다', async () => {
    const source = readFileSync(buttonCssPath, 'utf8')

    // "layerUikit()이 postcss.config.js에서 삭제됐다"를 그대로 재현: wrap 없이
    // unwrap만 있는 파이프라인. Button.module.css는 감싸지지 않은 채(원래 규칙들이
    // 최상위에 그대로) unwrap에 도달하므로, unwrap의 "정확히 하나의 `@layer uikit`
    // 일 것" 가정이 깨져 에러가 나야 한다.
    const brokenPlugins = [...basePlugins(), postcssUnwrapLayerUikit({ projectRoot: here })]

    await expect(
      postcss(brokenPlugins).process(source, { from: buttonCssPath }).async(),
    ).rejects.toThrow(/감싸져 있을 것으로 기대했지만/)
  })

  it('반대로 wrap만 있고 unwrap이 없으면(오늘의 프로덕션 빌드/Storybook과 동일) 결과가 감싸진 채로 남는다', async () => {
    const source = readFileSync(buttonCssPath, 'utf8')
    const wrapOnly = [...basePlugins(), layerUikit({ projectRoot: here })]

    const result = await postcss(wrapOnly).process(source, { from: buttonCssPath }).async()
    expect(result.css.startsWith('@layer uikit')).toBe(true)
  })
})
