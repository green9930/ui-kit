import globalData from '@csstools/postcss-global-data'
import customMedia from 'postcss-custom-media'
import layerUikit, { postcssUnwrapLayerUikit } from './postcss-layer-uikit.js'

// postcss-layer-uikit의 스코프(src/ 아래만 감싼다) 판단 기준이 되는 프로젝트 루트.
// `import.meta.url`은 vitest가 이 파일을 트랜스폼해서 로드할 때 실제 file: URL이
// 아닌 값을 줄 수 있어(직접 겪음 — `new URL('.', import.meta.url)`이 던진다) 쓰지
// 않는다. Vite/Storybook/vitest/이 저장소의 테스트 전부 저장소 루트를 cwd로 두고
// postcss를 돌리므로 process.cwd()로 충분하다.
const projectRoot = process.cwd()

/*
 * jsdom(vitest의 test.environment)은 `@layer`를 파싱은 한다 — `CSSLayerBlockRule`로
 * 정상적으로 인식되고 `cssRules`에도 노출된다(진짜 미지의 at-rule은 통째로 드롭되어
 * `cssRules.length === 0`이 되는 것과 다르다). 문제는 **적용**이다: jsdom의 style
 * resolution이 `CSSLayerBlockRule` 안으로 내려가 그 안의 규칙을 캐스케이드에 반영하는
 * 것까지는 구현하지 않았다 — 그래서 레이어 안의 선언은 파싱되고 보이기는 해도
 * `getComputedStyle`에는 나타나지 않는다. "파싱을 못 한다"가 아니라 "파싱은 되는데
 * 적용은 안 된다"가 정확한 설명이다.
 *
 * 그 결과는 같다: 감싼 채로 두면 컴포넌트 CSS 전체가 jsdom에서 무효가 되어, computed
 * style을 확인하는 기존 테스트가 전부 깨진다(직접 겪음 — 처음엔 vitest에서
 * `layerUikit()`을 통째로 뺐었는데, 그러면 이 wrap 로직 자체가 vitest 아래에서 전혀
 * 실행되지 않아 "wrap이 규칙을 빠뜨리거나 깨져도 테스트가 못 잡는다"는 문제가 남았다).
 *
 * 그래서 지금은 wrap을 vitest에서도 **항상 실행**하고, 그 뒤에 `postcssUnwrapLayerUikit()`
 * 으로 즉시 되돌린다 — wrap한 결과를 다시 원래 모양으로 푸는 것이라, wrap이 실제로
 * 뭔가를 하긴 하는지(파일을 못 찾거나, 규칙을 놓치거나, plugins 배열에서 빠지거나) 매
 * 테스트 실행마다 검증된다: unwrap은 "정확히 이 모양(leading `layer(uikit)` import +
 * 뒤따르는 `@layer uikit` 블록 하나)일 것"을 기대하고 아니면 에러를 던진다(자세한 근거는
 * postcss-layer-uikit.js의 `postcssUnwrapLayerUikit` 주석). `@layer`는 레이어 *사이의*
 * 우선순위만 바꾸고 레이어 *안의* specificity·소스 순서 캐스케이드에는 손대지 않으므로,
 * wrap→unwrap을 거쳐 jsdom에 넘어가는 최종 CSS는 원본과 동일하고 기존 컴포넌트 테스트가
 * 확인하는 내부 캐스케이드 결과도 그대로다 — 다만 이제 그 경로에 실제 wrap/unwrap 코드가
 * 매번 걸린다.
 *
 * 실제로 배포되는 `vite build`와 Storybook은 unwrap이 붙지 않으므로 wrap된 채로 나간다.
 */
const isVitest = !!process.env.VITEST

export default {
  plugins: [
    globalData({ files: ['./src/styles/media.css'] }),
    customMedia(),
    // 커스텀 미디어(`@media (--uikit-sm)` 등)가 표준 미디어쿼리로 풀린 *뒤에* 레이어로
    // 감싸는 순서를 기본값으로 택한다. 두 순서(레이어로 먼저 감싼 뒤 풀기 / 풀고 나서
    // 감싸기)를 실제로 바꿔 실측해보니 결과는 동일했다(postcss-custom-media는 중첩된
    // at-rule도 순회한다) — 그러니 "반대로 하면 깨진다"는 근거로 이 순서를 정당화하지
    // 않는다. 그래도 레이어 안에 커스텀 미디어를 두는 조합을 굳이 먼저 시험해볼 필요가
    // 없으므로, 표준화가 끝난 뒤에 감싸는 이 순서를 방어적 기본값으로 유지한다.
    layerUikit({ projectRoot }),
    ...(isVitest ? [postcssUnwrapLayerUikit({ projectRoot })] : []),
  ],
}
