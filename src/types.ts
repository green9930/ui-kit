export type Size = 'sm' | 'md' | 'lg'

/**
 * 기본 제공 스킴 5종은 자동완성을 위해 그대로 두고, 나머지는 `string`으로 열어둔다.
 * 소비자가 `[data-scheme="brand"] { --uikit-scheme-*: ... }`로 자기 스킴을 정의해
 * `colorScheme="brand"`처럼 쓰는 것이 런타임에서는 이미 동작하므로(스펙 참조),
 * 타입에서 막을 이유가 없다. `string`과의 유니온이라 IDE 자동완성에서 리터럴이
 * 사라지지 않도록 `(string & {})`로 감싼다 — 단순 `string`이면 TS가 유니온을
 * `string`으로 뭉개버려 5종 제안이 없어진다.
 */
export type ColorScheme =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'warning'
  | 'success'
  | (string & {})

export type Variant = 'solid' | 'outline' | 'ghost' | 'link'

/** Text/Heading 등 타이포그래피 컴포넌트의 크기 축. Size(sm/md/lg)와 별도인 이유는
 *  텍스트가 컨트롤보다 더 촘촘한 단계(xs, xl)를 필요로 하기 때문이다. */
export type TextSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** Avatar는 프로필 목록(xs)부터 프로필 페이지 헤더(xl)까지 폭이 넓어 TextSize와
 *  같은 5단계를 쓰지만, 의미가 다른 축이라 별도 타입으로 둔다. */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** 아이콘 전용 크기. --uikit-icon-size-*와 1:1로 대응한다. */
export type IconSize = 'xs' | 'sm' | 'md' | 'lg'

/** Text의 색 무게. subtle은 fg-subtle 추가로 생긴 세 번째 단계다(default > muted > subtle). */
export type Tone = 'default' | 'muted' | 'subtle'
