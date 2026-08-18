# 표면 그림자 — 배경색 반영 + 테마별 기법 분리

**상태**: 결정 완료, 구현 대기
**선행**: 표면 계열(Card / Alert) 사이클 완료
**계기**: "카드 형태로 보이는 컴포넌트들은 box-shadow가 조금씩 있으면 좋겠다.
단 배경색을 고려하고, 테마 전환 시 톤이 튀지 않게"

---

## 1. 측정이 뒤집은 전제

요청은 "다크→라이트 전환 시 한쪽이 너무 어둡거나 톤이 튀면 테마별로 나눠라"였다.
실제로 재보니 **문제의 방향이 반대였다.**

```
페이지 휘도    라이트 #ffffff = 1.0000    다크 #0f172a = 0.0088
```

다크에서 검정 그림자가 만들 수 있는 휘도차의 **천장이 0.88%다.** 알파 1.0으로 완전
불투명한 검정을 깔아도 그보다 클 수 없다 — 페이지가 이미 거의 검정이라 더 어두워질
여지가 없기 때문이다.

현재 토큰이 실제로 만드는 휘도차:

| | 라이트 | 다크 |
| --- | --- | --- |
| `--uikit-shadow-sm` | 11.00% | 0.44% |
| `--uikit-shadow-md` | 21.26% | 0.53% |

다크 토큰은 알파를 5배(0.1 → 0.5)로 올려 보상하려 했지만 **효과는 40배 약하다.**
알파를 올리는 것으로는 넘을 수 없는 벽이다.

참고로 다크에서 Card 면(gray-800)과 페이지(gray-900)의 휘도차만으로 **1.2%** — 어떤
검정 그림자보다 크다. 다크에서 카드가 보이는 것은 그림자 덕이 아니라 면 밝기 차이
덕이었다.

**그래서 테마별로 알파가 아니라 기법 자체를 나눈다.**

---

## 2. 두 테마, 두 기법, 하나의 선언

| | 기법 |
| --- | --- |
| 라이트 | 배경색을 섞은 **드롭 섀도** |
| 다크 | 위쪽 모서리의 **inset 림**(빛을 받는 것처럼) |

둘은 "위에서 빛이 온다"는 같은 약속을 서로 다른 방법으로 표현한다. 그래서 전환할 때
한쪽만 과하게 보이지 않는다.

기법이 다르지만 **선언은 하나로 유지한다.** 두 토큰이 각 테마에서 서로를 꺼 준다:

```css
.card {
  box-shadow:
    var(--uikit-shadow-rim),
    var(--uikit-shadow-geometry-sm) color-mix(in srgb,
      color-mix(in srgb, var(--uikit-card-shadow-tint) var(--uikit-shadow-tint-mix), black)
      var(--uikit-shadow-strength-sm), transparent);
}
```

(기하를 왜 토큰에서 가져오는지는 바로 아래 소절에 있다. 리터럴로 적으면 안 된다.)

- 라이트: `--uikit-shadow-rim`이 `0 0 #0000`(무해한 no-op)이고 드롭 섀도만 보인다
- 다크: `--uikit-shadow-strength-sm`이 `0%`라 `color-mix(… 0%, transparent)`가
  완전 투명이 되고 림만 보인다

`@media`나 테마별 규칙 중복 없이 토큰 값만으로 갈린다.

### 기하는 토큰으로, 색은 사용 지점에서

`0 1px 2px` 같은 치수가 컴포넌트 CSS에 남으면 "리터럴 치수 금지" 규약을 어긴다. 그래서
기하를 토큰으로 빼고 색만 컴포넌트가 붙인다:

```css
/* semantic.css */
--uikit-shadow-geometry-sm: 0 1px 2px;      /* 색이 없다 */

/* 컴포넌트 */
box-shadow: var(--uikit-shadow-rim), var(--uikit-shadow-geometry-sm) color-mix(…);
```

> **정정** — 초안은 기하 토큰 안에 색까지 넣고(`0 1px 2px var(--uikit-shadow-composed)`)
> 컴포넌트가 그 변수를 채우는 구조를 제안했다. **작동하지 않는다.** 커스텀 프로퍼티
> 치환은 토큰이 *선언된* `:root`에서 일어나고, 거기엔 `--uikit-shadow-composed`가 없어
> 토큰 전체가 guaranteed-invalid가 된다 — `box-shadow`가 통째로 `none`이 되어 그림자가
> 사라진다. 구현자가 실제 Blink에서 측정해 반증했고, 대조 실험(`:root`에 red, 컴포넌트에
> blue를 넣으면 빨강으로 렌더)이 원인을 못박았다.
>
> **이 함정은 jsdom이 판정하지 못한다** — 두 설계 모두 `var()` 문자열을 돌려주므로
> 양쪽 다 초록불이다. `follow-ups.md`에 일반 함정으로 기록했다.

---

## 3. 새 토큰

`semantic.css`에 넣는다 — 라이트/다크 두 블록이 있는 유일한 스타일시트다.

```
                              라이트                다크
--uikit-shadow-tint-mix       30%                   30%
--uikit-shadow-strength-sm    7%                    0%
--uikit-shadow-strength-md    14%                   0%
--uikit-shadow-rim            0 0 #0000             inset 0 1px 0 rgb(255 255 255 / 0.06)
```

기하 토큰 3개는 테마 공통이고 **색을 담지 않는다**(위 §2 정정 참고):

```
--uikit-shadow-geometry-sm      0 1px 2px
--uikit-shadow-geometry-md-1    0 4px 6px -1px      /* md는 두 겹이 한 그림자다 */
--uikit-shadow-geometry-md-2    0 2px 4px -2px
```

옆에 있는 `--uikit-shadow-sm/md/lg/xl`은 색까지 포함한 완성된 그림자라 성격이 다르다.
Foundation 문서에서 이 비대칭을 한 줄로 밝힌다.

**기존 `--uikit-shadow-sm/md/lg/xl`은 손대지 않는다.** Foundation 문서에 공개돼 있어
소비자가 직접 읽을 수 있고, 정의를 바꾸면 그쪽 동작이 조용히 바뀐다. 무채색 원시
토큰으로 남기고 색조가 들어간 것은 새 층으로 쌓는다.

### 강도를 7% / 14%로 정한 근거

기존 토큰이 만들던 휘도차에 맞췄다. 흰 면 기준으로 역산했고, 그래서 **기존
`elevated`를 쓰던 소비자에게 사실상 변화가 없다.**

| | 새 값 | 기존 |
| --- | --- | --- |
| Card `outline` (sm) | Δ10.8% | 11.0% |
| Card `elevated` (md) | Δ20.9% | 21.3% |

### 색조 비율 30%의 트레이드오프

`--uikit-shadow-tint-mix`를 올리면 색조는 선명해지지만 그림자가 **밝아진다**(틴트가
검정을 밀어내므로). 30%는 위 표의 휘도차를 기존 토큰에 맞추는 것을 우선한 값이다.
색조를 더 원하면 45~50%로 올리되 휘도차가 함께 떨어진다는 것을 알고 올린다.

---

## 4. 어느 색을 섞나

`color-mix(in srgb, <틴트> 30%, black)`은 곧 **틴트 색 × 0.30**이다. 즉 "그 면의 색을
어둡게 만든 것"이고, 물리적으로 그림자가 하는 일과 같다.

| 컴포넌트 | 틴트 출처 |
| --- | --- |
| Card `outline` / `elevated` | `--uikit-color-surface` |
| Card `filled` | `--uikit-card-filled-bg` |
| Alert **세 variant 전부** | `--uikit-scheme-solid-bg` |

Alert가 variant별 실제 배경(`subtle-bg` 등)이 아니라 **스킴 대표색 하나**를 쓰는 이유:
`subtle`의 배경은 warning-50처럼 아주 옅어서 검정에 섞으면 무채색과 거의 구별되지
않는다(색조폭 0.1). 그러면 요청하신 것 — 배경이 warning인데 그림자는 무채색 —
이 그대로 남는다. 스킴 대표색을 쓰면 세 variant가 모두 같은 계열의 그림자를 갖는다.

`outline` variant는 배경이 투명이지만 테두리가 스킴색이므로 같은 규칙을 적용한다.

### 측정된 결과 (라이트, 흰 페이지 위)

| | 그림자색 | 휘도차 | 색조폭 |
| --- | --- | --- | --- |
| Card `outline` / `elevated` (sm / md) | `rgb(77 77 77)` | 10.8% / 20.9% | 0.0 |
| Card `filled` (sm) | `rgb(74 75 76)` | 10.9% | 0.1 |
| Alert `primary` (500) | `rgb(0 46 53)` | 13.1% | 3.7 |
| Alert `secondary` (500) | `rgb(35 46 0)` | 12.9% | 3.2 |
| Alert `danger` (600) | `rgb(66 11 11)` | 13.9% | 3.8 |
| Alert `warning` (500) | `rgb(74 47 3)` | 12.3% | 4.9 |
| Alert `success` (700) | `rgb(6 38 18)` | 13.5% | 2.2 |

색조폭 = 합성된 픽셀의 RGB 최대-최소. 무채색이면 0이다.

> **정정** — 초안 표는 `danger`와 `success`를 각각 -500 단으로 계산했다. 틀렸다.
> `schemes.css`가 `--uikit-scheme-solid-bg`에 매핑하는 것은 danger는 **600**,
> success는 **700**이다(다른 셋만 500). Task 2 구현자가 빌드 산출물을 대상으로
> headless Blink에서 측정해 반증했고, 팔레트 값으로 다시 계산한 결과가 일치한다.
> 스킴마다 단이 다른 이유는 흰 글자를 얹었을 때의 대비 요구가 색상마다 다르기
> 때문이고, 그 결정은 Foundation 사이클에 있다.
>
> 결론은 바뀌지 않는다 — Alert가 Card보다 2~3%p 진하다는 서열도, 색조가 실제로
> 존재한다는 것도 그대로다.
>
> **두 번째 정정** — 초안은 Card의 `outline`과 `filled`를 한 줄에 묶어 둘 다
> `rgb(77 77 77)`이라고 적었다. `filled`의 틴트는 `--uikit-card-filled-bg`
> (→ gray-50 `#f8fafc`)라 `rgb(74 75 76)`이 맞다. 차이가 0.1%p라 눈에 띄지 않지만,
> **이 표는 테스트가 보호하지 않는 숫자들의 유일한 기록**이라 틀린 채로 남으면
> 영구적으로 틀린다. 전체 브랜치 리뷰가 Task 1 리포트의 Blink 측정값과 대조해 잡았다.

**Alert의 그림자가 Card보다 2%p 정도 진하게 나온다.** 스킴색이 흰 면보다 어두워서
생기는 자연스러운 결과다. 별도 토큰으로 맞추지 않는다 — Alert는 주의를 끄는 요소라
조금 더 present한 편이 의도에 맞고, 2%p는 나란히 놓고 봐야 겨우 구별되는 차이다.

---

## 5. 어디에 붙나

| | 라이트 강도 |
| --- | --- |
| Card `outline` | sm |
| Card `filled` | sm |
| Card `elevated` | md |
| Alert `subtle` / `outline` / `solid` | sm |

`elevated`가 계속 가장 떠 있어야 하므로 sm과 md의 서열이 유지된다(Δ10.8% vs 20.9%).

`CardHeader` / `CardBody` / `CardFooter`에는 붙이지 않는다 — 그림자는 Card라는 면
전체가 갖는 성질이고, 안쪽 구획마다 그림자가 생기면 카드가 여러 겹으로 보인다.

---

## 6. 검증

**jsdom에서 확인할 수 있는 것**

- variant마다 틴트 커스텀 프로퍼티가 기대한 토큰을 가리키는지
- `box-shadow`가 두 층(림 + 드롭)을 갖는지. `box-shadow`는 숏핸드가 아니라 `var()`를
  보존하고 캐스케이드도 정상 반영한다(표면 사이클에서 probe로 확립)
- 소비자 `className` 오버라이드가 이기는지 — 특이도 (0,1,0)이 유지되는지

**jsdom에서 확인할 수 없는 것**

`color-mix`가 실제로 무슨 색으로 풀리는지. jsdom의 `getComputedStyle`은 `var()`를
참조 문자열 그대로 돌려주므로 **합성 결과 색을 알 수 없다.** 위 §4 표는 팔레트 값으로
직접 계산해 얻은 것이고 이 문서가 그 기록이다. 값을 바꿀 때는 같은 계산을 다시 하거나
실제 브라우저에서 재본다 — 테스트가 잡아주지 않는다.

이것은 이 저장소가 이미 두 번 데인 함정과 같은 종류다(`follow-ups.md`의 "jsdom은
`var()` 참조 문자열을 돌려줄 뿐" 항목).

## 7. 다루지 않는 것

- 기존 `--uikit-shadow-sm/md/lg/xl`의 정의 변경
- `lg` / `xl` 단계에 대응하는 색조 층 — 지금 쓰는 곳이 없다
- hover/active에서 그림자가 자라는 상호작용 — Card에 `interactive`를 만들지 않기로 한
  결정(표면 스펙 §2-4)이 그대로 유효하다
- `forced-colors` 모드 — 그림자는 강제로 제거된다. 분리를 담당하는 테두리와 면 색은
  남으므로 별도 대응이 필요 없다
- Button / IconButton의 `--uikit-scheme-glow` — 다크 전용 네온 효과로 성격이 다르고
  이미 동작한다
