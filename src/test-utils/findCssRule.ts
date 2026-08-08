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
