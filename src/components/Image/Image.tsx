import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react'
import { cx } from '../../utils/cx'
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
      data-fit={fit}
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
        <span className={styles.fallback} aria-hidden={alt ? true : undefined}>
          {fallback}
        </span>
      ) : null}
    </span>
  )
})
