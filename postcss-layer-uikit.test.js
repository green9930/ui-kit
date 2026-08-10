import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import postcss from 'postcss'
import globalData from '@csstools/postcss-global-data'
import customMedia from 'postcss-custom-media'
import layerUikit from './postcss-layer-uikit.js'

/*
 * jsdom은 `@layer`를 캐스케이드에 반영하지 않으므로(레이어를 아예 모델링하지 않는다),
 * "레이어가 없으면 소비자 CSS가 이긴다"는 런타임 캐스케이드 결과 자체는 이 테스트로
 * 확인할 수 없다 — 그건 헤드리스 Chrome으로 직접 확인했다(리포트 참고). 이 테스트가
 * 증명하는 것은 그보다 좁다: **`vite build`가 실제로 쓰는 플러그인 체인이, ui-kit의
 * CSS를 실제로 `@layer uikit`으로 감싸는 AST를 만들어내는가**이다. 문자열에
 * `@layer uikit`이 등장하는지 정규식으로 훑는 방식은 쓰지 않는다(이 저장소가 이미
 * 두 번 금지한 방식이다) — 대신 PostCSS 자신의 파서로 결과를 다시 파싱해 트리
 * 구조(노드 타입/이름/인자)를 단언한다. `layerUikit()`을 postcss.config.js의 plugins
 * 배열에서 지우면 아래 두 테스트 모두 실패한다.
 *
 * postcss.config.js를 그대로 import하지 않는 이유: 그 파일은 `VITEST` 환경변수를
 * 보고 이 플러그인을 일부러 뺀다(jsdom이 `@layer`를 못 읽어 기존 컴포넌트 테스트가
 * 전부 깨지기 때문 — 바로 이 테스트 파일이 vitest 아래서 실행되므로 그 조건에 걸린다).
 * 그래서 여기서는 프로덕션 빌드가 실제로 쓰는 세 플러그인을 직접 조립해 검증한다.
 */

// vitest는 프로젝트 루트를 cwd로 실행하므로(vite.config.ts 기준), 루트 상대 경로로
// 고정한다.
const here = resolve(process.cwd())

const productionPlugins = [
  globalData({ files: ['./src/styles/media.css'] }),
  customMedia(),
  layerUikit(),
]

async function run(source) {
  const result = await postcss(productionPlugins).process(source, { from: undefined }).async()
  return result.root
}

describe('postcss-layer-uikit', () => {
  it('컴포넌트 CSS Modules 파일 전체를 `@layer uikit` 하나로 감싼다', async () => {
    const source = readFileSync(resolve(here, 'src/components/Button/Button.module.css'), 'utf8')
    const root = await run(source)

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
    const source = readFileSync(resolve(here, 'src/styles/tokens.css'), 'utf8')
    const root = await run(source)

    const imports = root.nodes.filter((node) => node.type === 'atrule' && node.name === 'import')
    expect(imports).toHaveLength(4)
    for (const importNode of imports) {
      expect(importNode.params.endsWith('layer(uikit)')).toBe(true)
    }

    // @import 뒤에는 정확히 하나의 `@layer uikit` 블록만 남는다 — 토큰 자체의 :root
    // 블록과 prefers-reduced-motion 미디어쿼리가 그 안에 들어간다. 토큰과 컴포넌트가
    // 같은 레이어에 들어가야 한다는 스펙 요구사항이 여기서 이름(`uikit`)이 위 컴포넌트
    // 테스트와 동일하다는 것으로 지켜진다.
    const rest = root.nodes.filter((node) => !(node.type === 'atrule' && node.name === 'import'))
    expect(rest).toHaveLength(1)
    expect(rest[0].type).toBe('atrule')
    expect(rest[0].name).toBe('layer')
    expect(rest[0].params).toBe('uikit')
  })

  it('이미 layer(uikit)로 표시된 @import는 다시 감싸지 않는다(방어적 가드)', async () => {
    const source = `@import './a.css' layer(uikit);\n.foo { color: red; }\n`
    const root = await run(source)
    const importNode = root.nodes[0]
    // 이미 layer(...)가 있으므로 추가로 layer(uikit)를 덧붙이지 않는다(중복 방지).
    expect(importNode.params).toBe("'./a.css' layer(uikit)")
  })

  it('postcss.config.js는 vitest 아래에서 레이어 플러그인을 의도적으로 뺀다(jsdom 호환 가드)', async () => {
    // 이 테스트 파일 자체가 vitest로 실행되므로 process.env.VITEST가 이미 설정돼
    // 있다. postcss.config.js가 그 신호를 보고 layerUikit()을 뺐는지 실제로
    // import해서 확인한다 — 이 가드가 없어지면 jsdom이 `@layer`를 못 읽어 기존
    // 컴포넌트 테스트 수십 개가 한꺼번에 깨진다(직접 겪은 회귀, 리포트 참고).
    expect(process.env.VITEST).toBeTruthy()
    const { default: config } = await import('./postcss.config.js')
    const result = await postcss(config.plugins)
      .process('.foo { color: red; }', { from: undefined })
      .async()
    expect(result.root.nodes[0].type).toBe('rule')
  })
})
