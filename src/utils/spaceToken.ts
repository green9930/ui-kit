// Tier 2 레이아웃 컴포넌트가 공유하는 간격 값 축. tokens.css의 --uikit-space-* 사다리와
// 1:1 대응하는 리터럴 유니온이다. 자유 값("1.5rem")을 받지 않는 이유는 스펙(2026-08-11
// tier2-layout) §1 참고 — gap 하나에 자유 값을 열면 디자인 시스템 밖 값이 상시로 새고
// 토큰을 만든 이유가 희미해진다. 타입으로 막는다.
export type SpaceToken = 0 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16

/**
 * SpaceToken을 그에 대응하는 --uikit-space-* 참조 문자열로 바꾼다. 1.5처럼 소수점이 있는
 * 키는 CSS 커스텀 프로퍼티 이름에 '.'을 쓸 수 없어 '-'로 바꾼 --uikit-space-1-5를 쓴다
 * (tokens.css 참고). `gap={0}`과 `gap` 미지정은 이 함수 호출 여부 자체로 갈린다 — 호출부가
 * `gap === undefined`일 때 이 함수를 아예 부르지 않아야 CSS 폴백(`var(--uikit-*-gap, 0)`)이
 * 살아난다. `if (gap)` 체크는 0을 falsy로 걸러내 이 둘을 구분하지 못하므로 쓰지 않는다.
 */
export function spaceVar(token: SpaceToken): string {
  return `var(--uikit-space-${String(token).replace('.', '-')})`
}
