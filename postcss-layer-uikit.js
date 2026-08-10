/*
 * ui-kit이 내놓는 모든 CSS를 `@layer uikit`으로 감싸는 PostCSS 플러그인.
 *
 * 왜 손으로 30여 개 파일을 고치지 않고 플러그인으로 하는가: 이 저장소의 모든 .css/
 * .module.css가 예외 없이 같은 변환(파일 전체를 `@layer uikit { ... }`로 감싸기)을
 * 받아야 하고, 사람이 30여 개 파일에 똑같은 작업을 반복하면 하나라도 빠뜨리거나
 * `@import` 처리를 file마다 다르게 하는 실수가 생기기 쉽다. 빌드 파이프라인(Vite →
 * PostCSS)에 한 번 꽂아두면 새 컴포넌트가 추가돼도 자동으로 같은 규칙을 받는다.
 *
 * `@import`는 특별 취급이 필요하다 — CSS 명세상 `@import`는 스타일시트의 다른 규칙보다
 * 앞에 와야 하므로 `@layer uikit { @import ... }`처럼 안쪽에 넣을 수 없다. 대신
 * `@import '...' layer(uikit);` 형태로 "이 import로 들어오는 내용을 uikit 레이어에
 * 넣어라"라고 표시한다. tokens.css의 네 `@import`(palette/semantic/schemes/reset)가
 * 이 경로를 탄다.
 *
 * 토큰과 컴포넌트가 같은 레이어(`uikit`)에 들어가야 한다는 스펙 요구사항(두 층을
 * 나누면 그 사이에 새 우선순위 경계가 생겨 지금 성립하는 소스 순서 규약이 깨진다)은
 * 이 플러그인이 모든 파일에 항상 같은 레이어 이름을 쓰는 것으로 지켜진다.
 */

const LAYER_NAME = 'uikit'

export default function postcssLayerUikit() {
  return {
    postcssPlugin: 'postcss-layer-uikit',

    Once(root, { postcss }) {
      const nodes = root.nodes
      if (!nodes || nodes.length === 0) return

      // 이미 감싸져 있으면 다시 감싸지 않는다 — 파이프라인 단계에 따라 이 플러그인이
      // 두 번 걸릴 가능성(예: @import가 먼저 개별 처리되고 나중에 합쳐진 결과물이
      // 다시 이 플러그인을 통과하는 경우)에 대한 방어다. 중첩된
      // `@layer uikit { @layer uikit { ... } } `은 문법적으로는 유효하지만 별도의
      // 서브레이어(`uikit.uikit`)를 만들어버려 의도와 달라진다.
      const alreadyWrapped = nodes.every((node) => {
        if (node.type === 'atrule' && node.name === 'import') {
          return typeof node.params === 'string' && /layer\(\s*uikit\s*\)/.test(node.params)
        }
        return node.type === 'atrule' && node.name === 'layer' && node.params === LAYER_NAME
      })
      if (alreadyWrapped) return

      const importNodes = []
      const restNodes = []

      // `@import`는 스타일시트 맨 앞에만 유효하므로, 앞에서부터 이어지는 @import를
      // 전부 모으고 그 뒤로는 전부 "나머지"로 취급한다.
      let sawNonImport = false
      for (const node of nodes) {
        if (!sawNonImport && node.type === 'atrule' && node.name === 'import') {
          importNodes.push(node)
        } else {
          sawNonImport = true
          restNodes.push(node)
        }
      }

      for (const importNode of importNodes) {
        if (!/layer\(/.test(importNode.params)) {
          importNode.params = `${importNode.params} layer(${LAYER_NAME})`
        }
      }

      if (restNodes.length > 0) {
        const layerRule = postcss.atRule({ name: 'layer', params: LAYER_NAME })
        // append는 넘겨준 노드를 옮긴다(원래 부모인 root에서 떼어 layerRule의
        // 자식으로 옮겨 붙인다) — 노드 내용을 복사하는 게 아니라 실제로 이동시켜야
        // 소스 순서(주석, raws 포함)가 그대로 보존된다.
        layerRule.append(restNodes)

        if (importNodes.length > 0) {
          root.insertAfter(importNodes[importNodes.length - 1], layerRule)
        } else {
          root.prepend(layerRule)
        }
      }
    },
  }
}

postcssLayerUikit.postcss = true
