/**
 * jsdom에는 포인터/키보드 포커스 히스토리가 없어 :hover/:focus-visible 등을
 * getComputedStyle로 검증할 수 없다. 대신 실제로 주입된 CSSOM에서 해당 규칙을
 * 찾아 선언을 직접 읽는다 — 소스 텍스트 정규식이 아니라 파싱된 규칙이라 테스트
 * 극장이 아니다. Tag.test.tsx에서 처음 쓰인 기법을 여러 컴포넌트 테스트가
 * 중복 정의하고 있어 여기로 뽑았다.
 *
 * fragments에 넘긴 문자열이 selectorText에 전부 포함되는 규칙을 찾는다 — 예를 들어
 * `[':focus-visible']`은 `:has(.input:focus-visible)`도 매칭하고,
 * `['data-invalid', ':focus-visible']`처럼 여러 조건을 함께 주면 두 조각을 모두
 * 포함하는 규칙(예: invalid+focus 조합 규칙)만 좁혀 찾을 수 있다.
 *
 * 리뷰 라운드 2 N2 — 여러 규칙이 매칭 조건을 만족하면 문서에 먼저 등장하는(=소스
 * 순서가 앞인) 규칙을 돌려준다. 그래서 호출부가 "첫 매칭"에 기대는 assertion을
 * 쓰면 암묵적으로 소스 순서에 결합된다 — 예를 들어 focus 규칙과 invalid+focus
 * 규칙이 자리를 바꾸면 `[':focus-visible']`만으로 찾던 호출부는 조용히 다른
 * 규칙을 가리키게 된다. 이 결합이 싫으면 fragments를 더 구체적으로 좁혀서
 * (예: 원치 않는 조건을 배제할 별도 fragment 추가) 의도한 규칙만 남게 해야 한다.
 *
 * 리뷰 라운드 2 N1 — 이 파일은 `src/` 밖에 둔다. `vite.config.ts`의 entry glob과
 * `dts` 플러그인은 전부 `src/**`만 보므로, 여기 두면 그 어떤 ignore 목록도 손대지
 * 않고 자동으로 배포 tarball에서 빠진다(무엇을 배포에 넣을지가 아니라 "src 밖에
 * 있다"는 사실 하나로 보장된다 — 나중에 test-utils가 늘어나도 별도로 기억해서
 * 막을 필요가 없다).
 */
export function findCssRule(
  className: string,
  fragments: string | string[],
): CSSStyleRule | undefined {
  const needed = Array.isArray(fragments) ? fragments : [fragments]

  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    for (const rule of Array.from(rules)) {
      if (
        rule instanceof CSSStyleRule &&
        rule.selectorText.includes(className) &&
        needed.every((fragment) => rule.selectorText.includes(fragment))
      ) {
        return rule
      }
    }
  }
  return undefined
}
