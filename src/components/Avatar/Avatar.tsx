'use client'

// 클라이언트 경계를 컴포넌트마다 선언한다. 실제 트리거는 forwardRef가 아니다(react-server
// 빌드에도 forwardRef는 있다 — 여기 적혀 있던 "forwardRef가 없어서"는 잘못된 실측이었다).
// 진짜 트리거는 ① asChild로 Slot을 타면 cloneElement가 ref를 항상 채워 넘겨 Flight
// 직렬화가 던지는 것, ② react-server 빌드에 없는 훅(useRef/useState/useEffect)을 쓰는
// 것 — 둘 다 이 파일 하나만 보고 안전을 보장할 수 없다(asChild는 소비자가 켜고, 훅
// 사용은 바뀔 수 있다), 그래서 경계를 컴포넌트 단위로 통일한다.

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cx } from '../../utils/cx'
import type { AvatarSize } from '../../types'
import '../../styles/tokens.css'
import styles from './Avatar.module.css'

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** 크기 단계. 기본 'md' */
  size?: AvatarSize
  /** 이미지 주소. 없거나 로드에 실패하면 이니셜/커스텀 폴백으로 떨어진다 */
  src?: string
  /** 이니셜 폴백을 만들 이름. 접근 가능한 이름(aria-label)에도 쓰인다 */
  name?: string
  /** 완전한 원형으로 만든다(기본은 radius-lg의 둥근 사각형) */
  isRound?: boolean
  /** name에서 파생한 이니셜 대신 보여줄 커스텀 폴백(아이콘 등) */
  fallback?: ReactNode
}

/*
 * 한글(자모/음절) 유니코드 블록 감지. 한글 이름은 성이 앞에 오고 대개 한 음절이라
 * (예: '김민수'), 서구식 "앞 글자 + 뒷 글자" 두 글자 규칙을 그대로 적용하면 이름
 * 중간을 잘라 의미 없는 조합이 된다(예: '김민수' → '김민'은 '민수'라는 이름을
 * 절반만 자른 것으로 읽힌다). 그래서 한글이 감지되면 첫 토큰(대개 이름 전체가
 * 공백 없이 붙어 있다)의 첫 글자, 즉 성 한 글자만 쓴다.
 */
const HANGUL_RE = /[ㄱ-ㆎ가-힣]/

function getInitials(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return ''

  const [first, ...rest] = trimmed.split(/\s+/)

  if (HANGUL_RE.test(first)) {
    return first.charAt(0)
  }

  // 서구식 이름: 첫 토큰 + 마지막 토큰의 첫 글자. 토큰이 하나뿐이면(예: 'Cher')
  // 그 글자 하나만 쓴다.
  const lastPart = rest[rest.length - 1]
  const initials = lastPart ? `${first.charAt(0)}${lastPart.charAt(0)}` : first.charAt(0)
  return initials.toUpperCase()
}

const DefaultPersonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.defaultIcon}>
    <circle cx="12" cy="8" r="3.5" fill="currentColor" />
    <path
      d="M4.5 19.5c0-3.6 3.4-6.5 7.5-6.5s7.5 2.9 7.5 6.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
)

type ImageStatus = 'loading' | 'loaded' | 'error'

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { size = 'md', src, name, isRound = false, fallback, className, ...rest },
  ref,
) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [status, setStatus] = useState<ImageStatus>(src ? 'loading' : 'error')

  // src가 바뀌면(다른 사람의 아바타로 전환 등) 이전 상태를 그대로 들고 있으면 안
  // 된다 — 이전 이미지가 'loaded'였다면 새 src가 아직 안 왔는데도 로드된 것처럼
  // 보인다.
  useEffect(() => {
    setStatus(src ? 'loading' : 'error')
  }, [src])

  // 브라우저 캐시에 이미 있는 이미지는 React가 onLoad 리스너를 붙이기도 전에
  // load 이벤트를 이미 쐈을 수 있다(특히 SSR 하이드레이션이나 빠른 캐시 히트).
  // 그러면 onLoad가 다시는 안 불려 폴백에 영구히 머무른다 — mount 시 이미 완료된
  // 이미지인지 직접 확인해 그 경우를 보정한다.
  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      setStatus('loaded')
    }
  }, [src])

  const showingFallback = status !== 'loaded'
  const initials = name ? getInitials(name) : ''
  const fallbackContent = fallback ?? (initials || <DefaultPersonIcon />)

  // 사진이 보일 때는 <img alt={name}>이 이미 접근 가능한 이름을 책임진다. 폴백이
  // 보일 때(이니셜/아이콘)는 그 자체가 의미 없는 글자·도형이라 컨테이너에
  // role="img" + aria-label로 name을 직접 실어줘야 스크린리더가 "김" 같은 글자를
  // 그대로 읽는 대신 전체 이름을 읽는다.
  const accessibleProps =
    showingFallback && name
      ? { role: 'img' as const, 'aria-label': name }
      : {}

  return (
    <span
      ref={ref}
      className={cx(styles.avatar, className)}
      data-size={size}
      data-round={isRound || undefined}
      {...accessibleProps}
      {...rest}
    >
      {src && status !== 'error' ? (
        // eslint-disable-next-line jsx-a11y/alt-text -- alt는 아래에서 name 유무에 따라 계산된다
        <img
          ref={imgRef}
          src={src}
          alt={name ?? ''}
          className={styles.image}
          // Image.tsx의 <img data-hidden>과 같은 뜻·같은 극성으로 맞춘 공개 CSS
          // 훅이다("이 img는 지금 시각적으로 눌려 있다"). 예전엔 여기만 반대
          // 극성(data-loaded)이라, 두 컴포넌트를 함께 스타일링하는 소비자가
          // 컴포넌트마다 조건을 뒤집어 써야 했다. 바로 아래 aria-hidden과 조건이
          // 같은 것도 읽기 쉬워진다.
          data-hidden={showingFallback || undefined}
          // 로드 전(opacity: 0으로만 숨겨져 있고 display는 그대로라 접근성 트리에서는
          // 안 사라짐)에도 alt=name이 살아있으면, 이 시점에 함께 보이는 폴백 컨테이너의
          // role="img" aria-label=name과 겹쳐 스크린리더가 같은 이름을 두 번 읽는다.
          // showingFallback(= 아직 로드 전) 동안은 img 쪽을 접근성 트리에서 완전히
          // 빼서 폴백만 이름을 낸다 — 로드가 끝나 fallback이 사라지는 순간 img가 유일한
          // role=img가 되며 자연히 이름을 이어받는다.
          aria-hidden={showingFallback || undefined}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
        />
      ) : null}
      {/*
       * name이 없을 때 이 span을 숨기지 않는다 — Image의 리뷰 라운드 1 M4에서 같은
       * 모양의 조건을 검토했지만 Avatar는 고치지 않기로 했다(Image.tsx의 fallback
       * 아키텍처 주석 참고). Image의 alt=""는 HTML이 표준화한 "이 이미지는 의미가
       * 없다"는 명시적 선언이라 실패 후에도 조용해야 하지만, Avatar의 name 부재는
       * "장식용"이 아니라 그냥 "텍스트 이름을 안 줬다"는 뜻이다 — 소비자가 넘긴
       * 커스텀 fallback(예: 자체 aria-label을 가진 아이콘)이 자기 접근성 시맨틱을
       * 그대로 노출하고 싶을 수 있어, 강제로 가리면 그 경로를 막아버린다.
       */}
      {showingFallback ? (
        <span className={styles.fallback} aria-hidden={name ? true : undefined}>
          {fallbackContent}
        </span>
      ) : null}
    </span>
  )
})
