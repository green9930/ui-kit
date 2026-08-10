import globalData from '@csstools/postcss-global-data'
import customMedia from 'postcss-custom-media'
import layerUikit from './postcss-layer-uikit.js'

/*
 * jsdom(vitest의 test.environment)은 `@layer`를 아예 파싱하지 못한다 — 알려진
 * at-rule로 인식하지 못하고 통째로 opaque한 UNKNOWN_RULE 하나로 삼켜버려서, 그
 * 안의 규칙은 CSSOM에도 노출되지 않고 당연히 캐스케이드에도 반영되지 않는다
 * (실측: `@layer uikit { .foo { color: red } }`를 jsdom에 넣으면
 * `styleSheets[0].cssRules[0].type === 0`이고 안쪽 `.foo` 규칙은 완전히 사라진다).
 * 감싼 채로 두면 컴포넌트 CSS 전체가 jsdom에서 무효가 되어, computed style을
 * 확인하는 기존 테스트가 전부 깨진다.
 *
 * `@layer`는 레이어 *사이의* 우선순위만 바꾸고 레이어 *안의* specificity·소스
 * 순서 캐스케이드에는 손대지 않으므로, 감싸지 않은 채로 내부 캐스케이드를
 * 테스트해도 프로덕션과 결과가 같다 — 이 저장소의 기존 컴포넌트 테스트가
 * 확인하는 대상이 정확히 그 내부 캐스케이드다. 그래서 vitest에서만(`VITEST`는
 * vitest가 자동으로 세팅하는 환경변수) 레이어 wrap 플러그인을 뺀다. 실제로
 * 배포되는 `vite build`(및 Storybook)에는 항상 붙는다.
 */
const isVitest = !!process.env.VITEST

export default {
  plugins: [
    globalData({ files: ['./src/styles/media.css'] }),
    customMedia(),
    // 커스텀 미디어(`@media (--uikit-sm)` 등)가 표준 미디어쿼리로 완전히 풀린
    // *뒤에* 레이어로 감싸야 한다 — 순서를 바꾸면 postcss-custom-media가 아직
    // `@layer` 안에 중첩된 `@media (--uikit-*)`를 못 찾아 못 풀 가능성을 배제할 수
    // 없다(지금은 실제로 이 커스텀 미디어를 쓰는 규칙이 하나도 없어 겉으로 드러나지
    // 않지만, 나중에 breakpoint를 쓰는 컴포넌트가 생기면 바로 문제가 된다). 그래서
    // 항상 맨 마지막에 둔다.
    ...(isVitest ? [] : [layerUikit()]),
  ],
}
