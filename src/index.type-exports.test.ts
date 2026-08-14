/*
 * 배럴의 **타입** export 가드.
 *
 * 왜 별도 파일인가: 각 컴포넌트 테스트의 `describe('barrel')` 블록은 `toHaveProperty`로
 * *값* export만 확인한다. 타입은 그 코드가 실행되기 한참 전에 지워지므로, 배럴에서
 * `export type { CardProps, … }` 줄을 통째로 지워도 673개 테스트가 전부 초록이고
 * `tsc --noEmit`도 깨끗했다(전체 브랜치 리뷰 I-1, 실측). 정작 소비자는
 * `dist/index.d.ts`에서 "has no exported member" 7개를 받는다.
 *
 * 어떻게 잡는가 — 두 층으로 잡는다:
 *
 * 1. `BarrelTypeExports` 튜플이 각 이름을 **타입 위치에서** 참조한다. 배럴에서 하나라도
 *    사라지면 `tsc --noEmit`(= `pnpm build`의 첫 단계)이 "Namespace ''./index'' has no
 *    exported member 'X'"로 실패한다. 이 파일은 tsconfig의 `include: ["src"]` 안이라
 *    반드시 타입 체크를 받는다(vite build의 entry glob은 `*.test.*`를 제외하므로 dist에는
 *    들어가지 않는다).
 * 2. 아래 런타임 테스트가 `src/index.ts`를 직접 읽어 `export type {…}`로 내보내는 이름
 *    개수를 세고 튜플 길이와 대조한다. 그래서 `pnpm test`만 돌려도(빌드를 안 돌려도)
 *    타입 export가 사라진 순간 빨간불이 난다.
 *
 * 이름을 여기 손으로 나열하는 것은 중복이지만 **의도된 중복**이다. 기대치를
 * `src/index.ts`에서 파생하면 그 파일이 곧 정답이 되어버려, 정확히 이 결함(배럴에서
 * 지워진 것)을 원리적으로 못 잡는다. 가드는 검사 대상과 독립적이어야 한다.
 */
import { readFileSync } from 'node:fs'
import { resolve as resolvePath } from 'node:path'
import { describe, expect, it } from 'vitest'
import type * as UiKit from './index'

type BarrelTypeExports = [
  UiKit.ButtonProps,
  UiKit.ButtonVariant,
  UiKit.InputProps,
  UiKit.InputVariant,
  UiKit.TextareaProps,
  UiKit.TextareaResize,
  UiKit.TextareaVariant,
  UiKit.CheckboxProps,
  UiKit.RadioProps,
  UiKit.SwitchProps,
  UiKit.LabelProps,
  UiKit.HelperTextProps,
  UiKit.ErrorMessageProps,
  UiKit.IconButtonProps,
  UiKit.IconButtonVariant,
  UiKit.LinkProps,
  UiKit.LinkUnderline,
  UiKit.LinkVariant,
  UiKit.TextAlign,
  UiKit.TextProps,
  UiKit.HeadingLevel,
  UiKit.HeadingProps,
  UiKit.HeadingSize,
  UiKit.BadgeProps,
  UiKit.BadgeVariant,
  UiKit.TagProps,
  UiKit.TagVariant,
  UiKit.AvatarProps,
  UiKit.IconProps,
  UiKit.CodeProps,
  UiKit.CodeVariant,
  UiKit.KbdProps,
  UiKit.KbdSize,
  UiKit.SpinnerProps,
  UiKit.ProgressBarProps,
  UiKit.SkeletonProps,
  UiKit.SkeletonVariant,
  UiKit.DividerOrientation,
  UiKit.DividerProps,
  UiKit.DividerVariant,
  UiKit.ImageFit,
  UiKit.ImageProps,
  UiKit.AspectRatioProps,
  UiKit.VisuallyHiddenProps,
  UiKit.FormFieldProps,
  UiKit.StackAlign,
  UiKit.StackDirection,
  UiKit.StackJustify,
  UiKit.StackProps,
  UiKit.GridAlign,
  UiKit.GridColumns,
  UiKit.GridJustify,
  UiKit.GridProps,
  UiKit.ContainerProps,
  UiKit.ContainerSize,
  UiKit.CenterProps,
  UiKit.SpacerAxis,
  UiKit.SpacerProps,
  UiKit.ScrollAreaAxis,
  UiKit.ScrollAreaProps,
  UiKit.StickyPosition,
  UiKit.StickyProps,
  UiKit.StickyZIndex,
  // ↓ 표면 사이클이 추가한 7개. 값 쪽은 Card.test.tsx:174와 Alert.test.tsx:538이
  //   이미 잡고 있었지만 타입 쪽은 이 파일이 생기기 전까지 커버가 0이었다.
  UiKit.CardProps,
  UiKit.CardVariant,
  UiKit.CardHeaderProps,
  UiKit.CardBodyProps,
  UiKit.CardFooterProps,
  UiKit.AlertProps,
  UiKit.AlertVariant,
  // ↓ 컴포넌트에 속하지 않는 공용 타입들(src/types.ts, src/utils/spaceToken.ts)
  UiKit.Size,
  UiKit.ColorScheme,
  UiKit.Variant,
  UiKit.Tone,
  UiKit.TextSize,
  UiKit.AvatarSize,
  UiKit.IconSize,
  UiKit.FontWeight,
  UiKit.SpaceToken,
]

/*
 * 튜플 길이를 런타임으로 끌어내리는 유일한 연결점이다. 위 목록에서 이름을 지우면
 * 이 줄이 먼저 타입 에러를 낸다(79에 78을 기대하게 되므로).
 */
const EXPECTED_TYPE_EXPORT_COUNT: BarrelTypeExports['length'] = 79

/** `export type { A, B }` / 여러 줄 형태 모두에서 이름만 뽑아낸다. */
function typeExportNamesOf(source: string): string[] {
  return [...source.matchAll(/export type \{([\s\S]*?)\}/g)].flatMap((match) =>
    match[1]
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean),
  )
}

describe('barrel type exports (src/index.ts)', () => {
  it('re-exports exactly the types this file pins at compile time', () => {
    // jsdom 환경에서는 `import.meta.url`이 file: URL이 아니라 http:라 `new URL(…)`로
    // 파일을 열 수 없다(실측) — vitest의 cwd는 이 저장소 루트다.
    const source = readFileSync(resolvePath(process.cwd(), 'src/index.ts'), 'utf8')
    const names = typeExportNamesOf(source)

    expect(new Set(names).size, '같은 타입이 두 번 export된다').toBe(names.length)
    // 개수가 어긋나면 둘 중 하나다: 배럴에서 타입 export가 사라졌거나(→ 소비자의
    // dist/index.d.ts에서 사라진다), 새 타입이 추가됐는데 위 튜플에 안 올라왔거나.
    // 어느 쪽이든 위 튜플을 손보면서 무엇이 공개 계약인지 다시 확인하게 된다.
    expect(names.length).toBe(EXPECTED_TYPE_EXPORT_COUNT)
  })
})
