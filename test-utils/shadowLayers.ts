/**
 * `box-shadow` 계산값을 최상위 쉼표에서 잘라 층 배열로 돌려준다.
 *
 * `box-shadow`는 숏핸드가 아니라 jsdom이 선언 텍스트를 **줄바꿈과 들여쓰기까지 그대로**
 * 돌려준다(실측). 층을 세려면 최상위 쉼표에서만 잘라야 하는데 `color-mix()` 안쪽에도
 * 쉼표가 있으므로 괄호 깊이를 센다. 공백은 먼저 정규화해 CSS 쪽 줄바꿈 위치가 바뀌어도
 * 테스트가 깨지지 않게 한다 — 검증 대상은 서식이 아니라 "몇 층이고 각 층이 어느 토큰을
 * 읽는가"다.
 *
 * Card와 Alert가 같은 그림자 구조를 쓰므로 두 벌이 되지 않게 여기로 뽑았다. `src/` 밖에
 * 두는 이유는 findCssRule.ts와 같다 — `vite.config.ts`의 entry glob과 dts 플러그인이
 * `src/**`만 보므로 배포 tarball에서 자동으로 빠진다.
 */
export function shadowLayers(value: string): string[] {
  // `)` 뒤의 공백은 의미가 있다(색과 백분율을 가르는 자리) — 지우지 않는다.
  const normalized = value
    .replace(/\s*,\s*/g, ',')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+/g, ' ')
    .trim()

  const layers: string[] = []
  let depth = 0
  let current = ''
  for (const char of normalized) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      layers.push(current)
      current = ''
      continue
    }
    current += char
  }
  if (current) layers.push(current)
  return layers
}

/**
 * 드롭 섀도 한 층 = <기하 토큰> + 틴트를 강도만큼 투명도에 섞은 색. 기하와 색이 토큰
 * 하나로 합쳐져 있지 않고 **사용처에서 이어 붙는** 것이 이 층의 구조다(합치면 :root에서
 * 치환이 끝나 그림자가 사라진다 — semantic.css 정의부 주석의 실측).
 *
 * 어느 기하 토큰을 읽는지까지 못박는다 — 강도 토큰만 확인하면 기하가 조용히 바뀌어도
 * (예: Card의 elevated가 sm 기하로 내려앉아도) 잡히지 않는다.
 *
 * `colorProperty`는 컴포넌트마다 다른 로컬 별칭이다(`--uikit-card-shadow-color` /
 * `--uikit-alert-shadow-color`) — 그 이름까지 인자로 받아야 Card의 기대값이 Alert에
 * 그대로 통과하는 일이 없다.
 */
export function dropShadowLayer(
  colorProperty: string,
  geometryToken: string,
  strengthToken: string,
): string {
  return `${geometryToken} color-mix(in srgb,var(${colorProperty}) ${strengthToken},transparent)`
}
