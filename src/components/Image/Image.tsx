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
import '../../styles/tokens.css'
import styles from './Image.module.css'

export type ImageFit = 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'

export interface ImageProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 이미지 주소 */
  src: string
  /**
   * 대체 텍스트. 필수다 — 장식용이라 접근 가능한 이름이 필요 없는 이미지도
   * alt=""를 명시적으로 넘겨야 한다. 옵셔널로 열어두면 "깜빡하고 안 넘긴 것"과
   * "의도적으로 장식용인 것"을 타입에서 구분할 방법이 없어진다.
   */
  alt: string
  /** object-fit 매핑. 기본 'cover' */
  fit?: ImageFit
  /** 로드 실패 시 img 대신 보여줄 내용 */
  fallback?: ReactNode
  /** 기본 'lazy' */
  loading?: 'lazy' | 'eager'
}

type ImageStatus = 'loading' | 'loaded' | 'error'

/**
 * fallback 아키텍처는 Avatar가 이미 겪은 이중 발화 버그를 그대로 물려받지 않도록
 * 설계했다 — Avatar.tsx 참고. 이미지가 로드/대기 중일 때는 <img alt>가 접근 가능한
 * 이름을 책임진다. 로드에 실패하고 fallback이 있을 때는 <img>를 접근성 트리에서
 * aria-hidden으로 완전히 빼고, fallback을 담은 컨테이너에 role="img" +
 * aria-label={alt}를 실어 이름의 출처를 fallback 쪽 하나로만 좁힌다(alt가 빈
 * 문자열이면 장식용이라는 뜻이므로 이 경우 role/aria-label을 아예 안 붙인다 —
 * 실패해도 계속 장식용이어야 한다). <img>는 src가 바뀌었을 때 다시 로드를
 * 시도해야 하므로 에러 상태에서도 DOM에서 완전히 제거하지 않고 그대로 둔다.
 *
 * fallback *콘텐츠* 자체은 alt 유무와 무관하게 항상 aria-hidden이다(리뷰 라운드 1
 * M4로 수정 — 이전에는 `aria-hidden={alt ? true : undefined}`라서 alt=""(장식용)일
 * 때 fallback 노드가 그대로 노출돼, "실패해도 계속 장식용이어야 한다"는 위 문장과
 * 실제 동작이 어긋났다). alt가 있으면 이름은 이미 wrapper의 role="img"+aria-label이
 * 전담하므로 fallback 콘텐츠를 또 노출하면 이중 발화가 된다. alt=""(장식용)면
 * wrapper에 role/aria-label 자체가 없으니 fallback도 조용해야 "장식용"이라는 선언이
 * 실패 후에도 유지된다 — 두 경우 모두 결론은 "fallback 콘텐츠는 항상 숨긴다"로 같다.
 * Avatar.tsx:133은 같은 모양의 조건(`aria-hidden={name ? true : undefined}`)을
 * 그대로 두었다 — Avatar의 `name`은 Image의 `alt`와 다르다: `alt=""`은 HTML의
 * 표준화된 "이 이미지는 의미가 없다"는 명시적 선언이지만, Avatar의 `name` 부재는
 * "장식용"이 아니라 단지 "텍스트 이름을 안 줬다"는 뜻이라 소비자가 넘긴 커스텀
 * fallback이 자기 자신의 접근성 시맨틱(예: 자체 aria-label을 가진 아이콘)을 그대로
 * 노출하길 원할 수 있다. 그래서 Avatar는 고치지 않았다 — 두 컴포넌트는 "이름 없음"이
 * 의미하는 바가 다르다.
 */
export const Image = forwardRef<HTMLSpanElement, ImageProps>(function Image(
  { src, alt, fit = 'cover', fallback, loading = 'lazy', className, ...rest },
  ref,
) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [status, setStatus] = useState<ImageStatus>('loading')

  // src가 바뀌면(다른 사진으로 전환 등) 이전 상태를 그대로 들고 있으면 안 된다 —
  // Avatar와 동일한 이유.
  useEffect(() => {
    setStatus('loading')
  }, [src])

  // 브라우저 캐시에 이미 있는 이미지는 onLoad 리스너가 붙기 전에 이미 load
  // 이벤트를 쐈을 수 있다 — Avatar와 동일한 보정.
  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth > 0) {
      setStatus('loaded')
    }
  }, [src])

  const showingFallback = status === 'error' && fallback !== undefined
  const wrapperAccessibleProps =
    showingFallback && alt ? { role: 'img' as const, 'aria-label': alt } : {}

  return (
    <span
      ref={ref}
      className={cx(styles.image, className)}
      {...wrapperAccessibleProps}
      {...rest}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        className={styles.img}
        data-fit={fit}
        data-hidden={showingFallback || undefined}
        aria-hidden={showingFallback || undefined}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
      />
      {showingFallback ? (
        <span className={styles.fallback} aria-hidden="true">
          {fallback}
        </span>
      ) : null}
    </span>
  )
})
