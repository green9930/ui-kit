/*
 * ui-kit이 내놓는 모든 CSS를 `@layer uikit`으로 감싸는 PostCSS 플러그인과, 그
 * 역변환(테스트 전용) 플러그인.
 *
 * 왜 손으로 30여 개 파일을 고치지 않고 플러그인으로 하는가: `src/styles/*.css`와
 * 컴포넌트 CSS Modules 27개가 예외 없이 같은 변환(파일 전체를 `@layer uikit { ... }`로
 * 감싸기)을 받아야 하고, 사람이 30여 개 파일에 똑같은 작업을 반복하면 하나라도
 * 빠뜨리거나 `@import` 처리를 file마다 다르게 하는 실수가 생기기 쉽다. 빌드
 * 파이프라인(Vite → PostCSS)에 한 번 꽂아두면 새 컴포넌트가 추가돼도 자동으로 같은
 * 규칙을 받는다.
 *
 * `@import`는 특별 취급이 필요하다 — CSS 명세상 `@import`는 스타일시트의 다른 규칙보다
 * 앞에 와야 하므로 `@layer uikit { @import ... }`처럼 안쪽에 넣을 수 없다. 대신
 * `@import '...' layer(uikit);` 형태로 "이 import로 들어오는 내용을 uikit 레이어에
 * 넣어라"라고 표시한다. tokens.css의 네 `@import`(palette/semantic/schemes/reset)가
 * 이 경로를 탄다.
 *
 * (실제로는 `vite build`가 `@import`를 PostCSS 실행 전에 이미 완전히 인라인하므로 —
 * dist/assets/tokens.css에 `@import`가 하나도 남지 않는 것으로 확인함 — 이 분기가
 * 프로덕션에서 타는 일은 없다. 그래도 지운다: (1) 이 파일을 직접 postcss(source)로
 * 돌리는 유닛 테스트·다른 도구가 `@import`를 인라인하지 않은 원본을 넣을 수 있고,
 * (2) Vite의 인라인 시점이 바뀌면 언제든 실사용 경로가 될 수 있다. 다만 주의:
 * 만약 그 시점이 바뀌어서 각 `@import` 대상 파일이 *개별적으로* 이 플러그인을 먼저
 * 통과한 뒤(그래서 파일 자체가 이미 `@layer uikit { ... }`로 감싸진 채) 그 결과가
 * `@import 'x' layer(uikit)`로 다시 참조되면, 브라우저는 그 import 내용을 위해
 * `uikit` 안의 서브레이어(`uikit.uikit`)를 만든다 — 최상위 `uikit`과는 다른
 * 레이어라 우선순위가 달라진다. 아래 `alreadyWrapped` 가드는 "파일 하나를 두 번
 * 감싸는 것"만 잡고 이 "이미 감싸진 파일을 layer() import로 참조하는" 경우는
 * 잡지 못한다 — 지금은 Vite가 인라인을 먼저 끝내 발생하지 않는 시나리오이므로
 * 손대지 않고 이 사실만 남긴다.)
 *
 * 토큰과 컴포넌트가 같은 레이어(`uikit`)에 들어가야 한다는 스펙 요구사항(두 층을
 * 나누면 그 사이에 새 우선순위 경계가 생겨 지금 성립하는 소스 순서 규약이 깨진다)은
 * 이 플러그인이 모든 파일에 항상 같은 레이어 이름을 쓰는 것으로 지켜진다.
 */

import { relative, sep } from 'node:path'

const LAYER_NAME = 'uikit'

/*
 * 이 플러그인의 적용 범위를 `src/` 아래로 한정한다. 스코프 없이 postcss.config.js에
 * 꽂으면 `.storybook/preview.css`처럼 스펙 범위 밖의 CSS까지 감싸버린다 — 실제로
 * 리뷰에서 걸렸다: `.storybook/preview.css`의 `body { ... }`가 `@layer uikit` 안에
 * 들어가면, Storybook 자신의(레이어 없는) 다른 스타일이 그걸 이겨버린다. 아무것도
 * 배포되진 않지만(Storybook은 npm에 실리지 않는다) 스펙이 정한 범위(src/styles/*.css +
 * 컴포넌트 CSS Modules)를 벗어난 부수 효과라 막는다.
 */
function isInScope(root, projectRoot) {
  const file = root.source && root.source.input && root.source.input.file
  // 파일 경로가 없다(문자열을 바로 postcss()에 넘긴 경우, 예: 유닛 테스트) — 스코프를
  // 판단할 근거가 없으므로 판단을 보류하고 감싼다. 프로덕션 빌드/Storybook에서
  // PostCSS가 처리하는 모든 파일은 항상 실제 경로를 갖는다.
  if (!file) return true
  const rel = relative(projectRoot, file)
  const firstSegment = rel.split(sep)[0]
  return firstSegment === 'src'
}

function collectImportsAndRest(nodes) {
  const importNodes = []
  const restNodes = []
  let sawNonImport = false
  for (const node of nodes) {
    if (!sawNonImport && node.type === 'atrule' && node.name === 'import') {
      importNodes.push(node)
    } else {
      sawNonImport = true
      restNodes.push(node)
    }
  }
  return { importNodes, restNodes }
}

/**
 * `@layer uikit`으로 감싸는 정방향 플러그인.
 */
export default function postcssLayerUikit(options = {}) {
  const projectRoot = options.projectRoot ?? process.cwd()

  return {
    postcssPlugin: 'postcss-layer-uikit',

    Once(root, { postcss }) {
      if (!isInScope(root, projectRoot)) return

      const nodes = root.nodes
      if (!nodes || nodes.length === 0) return

      // 이미 감싸져 있으면 다시 감싸지 않는다 — 파이프라인 단계에 따라 이 플러그인이
      // 두 번 걸릴 가능성에 대한 방어다. 중첩된
      // `@layer uikit { @layer uikit { ... } } `은 문법적으로는 유효하지만 별도의
      // 서브레이어(`uikit.uikit`)를 만들어버려 의도와 달라진다.
      const alreadyWrapped = nodes.every((node) => {
        if (node.type === 'atrule' && node.name === 'import') {
          return typeof node.params === 'string' && /layer\(\s*uikit\s*\)/.test(node.params)
        }
        return node.type === 'atrule' && node.name === 'layer' && node.params === LAYER_NAME
      })
      if (alreadyWrapped) return

      const { importNodes, restNodes } = collectImportsAndRest(nodes)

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

/**
 * 위 플러그인의 역변환. **테스트 전용**이다 — jsdom은 `@layer`를 파싱은 하지만
 * `CSSLayerBlockRule`을 style resolution 단계에서 내려가 적용하지 않으므로(레이어
 * *안*의 규칙이 죽지는 않지만 계산되지도 않는다 — "파싱은 되는데 적용이 안 된다"),
 * vitest(jsdom) 아래에서는 `postcssLayerUikit()`으로 감싼 뒤 바로 이 플러그인으로
 * 다시 풀어서 최종적으로 jsdom에 넘어가는 CSS는 감싸지지 않은 모양을 유지한다.
 *
 * 감싸는 로직과 별개의 플러그인으로 뒀지, `postcssLayerUikit()`을 안 쓰는 게 아니다 —
 * 그러면 실제 wrap 코드가 vitest 아래에서 전혀 실행되지 않아, wrap이 규칙을
 * 빠뜨리거나 순서를 흐트러뜨리는 버그가 있어도 아무 테스트도 잡지 못한다(리뷰 C2).
 * 이 플러그인은 wrap이 만든 정확히 그 모양(leading `@import ... layer(uikit)` +
 * 뒤따르는 `@layer uikit` 블록 하나)을 기대하고, 그 모양이 아니면 **에러를 던진다** —
 * `layerUikit()`이 plugins 배열에서 빠지거나, wrap이 규칙을 빠뜨리거나, `alreadyWrapped`
 * 가드가 감쌀 파일을 잘못 건너뛰면 이 단언이 즉시 깨져서 vitest가 그 CSS를 처리하는
 * 모든 테스트 파일에서 시끄럽게 실패한다 — "감싸지 않은 채 계속 통과"를 막는 것이
 * 이 플러그인의 유일한 존재 이유다.
 */
export function postcssUnwrapLayerUikit(options = {}) {
  const projectRoot = options.projectRoot ?? process.cwd()

  return {
    postcssPlugin: 'postcss-unwrap-layer-uikit',

    OnceExit(root) {
      if (!isInScope(root, projectRoot)) return

      const nodes = root.nodes
      if (!nodes || nodes.length === 0) return

      const { importNodes, restNodes } = collectImportsAndRest(nodes)

      for (const importNode of importNodes) {
        if (!/layer\(\s*uikit\s*\)\s*$/.test(importNode.params)) {
          throw importNode.error(
            `postcss-unwrap-layer-uikit: 이 @import에 layer(uikit)이 없다 — ` +
              `postcss-layer-uikit이 postcss.config.js의 plugins 배열에서 빠졌거나 ` +
              `순서가 바뀐 것으로 보인다.`,
            { plugin: 'postcss-unwrap-layer-uikit' },
          )
        }
        importNode.params = importNode.params.replace(/\s*layer\(\s*uikit\s*\)\s*$/, '')
      }

      if (restNodes.length === 0) return

      const wrapped =
        restNodes.length === 1 &&
        restNodes[0].type === 'atrule' &&
        restNodes[0].name === 'layer' &&
        restNodes[0].params === LAYER_NAME

      if (!wrapped) {
        throw root.error(
          `postcss-unwrap-layer-uikit: 이 파일이 \`@layer ${LAYER_NAME}\` 하나로 ` +
            `감싸져 있을 것으로 기대했지만 그렇지 않다(최상위 노드 ${restNodes.length}개, ` +
            `첫 노드 ${restNodes[0]?.type}/${restNodes[0]?.name ?? restNodes[0]?.selector ?? ''}). ` +
            `postcss-layer-uikit이 빠졌거나, wrap이 규칙을 놓쳤거나, alreadyWrapped 가드가 ` +
            `이 파일을 잘못 건너뛴 것으로 보인다.`,
          { plugin: 'postcss-unwrap-layer-uikit' },
        )
      }

      const layerRule = restNodes[0]
      const children = [...layerRule.nodes]
      if (children.length > 0) {
        // 옮기기 전에 먼저 layerRule에서 떼어낸다(`child.remove()`) — PostCSS의
        // `Root#normalize`는 "아직 부모가 있는 노드"를 옮길 때 원래 raws.before를
        // 지우고 주변 노드에서 새로 추측한 값으로 덮어써버린다(부모가 없는, 즉 이미
        // 떼어진 노드만 원래 spacing을 지켜준다 — postcss/lib/root.js의 `keepBefore`
        // 로직). 먼저 떼지 않고 `layerRule.replaceWith(...children)`을 바로 부르면
        // 빈 줄/주석 앞뒤 공백이 사라져서(원본과 바이트 단위로 달라짐), 실측으로
        // 이 순서를 확인하고 고쳤다.
        children.forEach((child) => child.remove())
        layerRule.replaceWith(...children)
      } else {
        layerRule.remove()
      }
    },
  }
}

postcssUnwrapLayerUikit.postcss = true
