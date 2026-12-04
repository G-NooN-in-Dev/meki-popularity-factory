# Tailwind Theme 레퍼런스

이 문서는 `theme.css`의 공통 `@theme` 토큰과 사용법을 설명합니다.

토큰을 추가·변경할 때는 `theme.css`만 수정하고, 이 문서를 함께 갱신합니다.

## 다크 모드

- `@custom-variant dark`로 class 기반 다크 모드를 사용합니다.
- 루트(`html`)에 `dark` 클래스를 붙여 제어합니다. (앱: `next-themes`, localStorage 키 `meki-theme`)
- 브랜드 테마: 라이트=`tangerine`(귤), 다크=`grape`(포도). 시맨틱 `primary`/`accent`/`ring`/`sidebar-*`가 모드에 맞게 재매핑됩니다.
- `.dark`에서 `--color-grayscale-*`(포도빛 뉴트럴)와 시맨틱 색을 재매핑합니다. 기존 `text-grayscale-*` / `bg-grayscale-*`가 파일별 `dark:` 없이 어두워집니다.
- `bg-white` 등 토큰 밖 색은 `bg-card` / `bg-background`로 바꾸거나 `dark:`를 붙입니다.
- 예시: `dark:bg-grayscale-900 dark:text-grayscale-100` (필요 시 명시적 오버라이드)

## container

- `--container-center: true` — 페이지 콘텐츠 중앙 정렬
- `--container-padding*` — 브레이크포인트별 좌우 여백
- 예시: `container max-w-content`

## breakpoints (`--breakpoint-*`)

- `xxs: 320px`, `xs: 480px`, `sm: 640px`, `md: 768px`, `tab: 896px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`
- `tab`: md와 lg 사이. 4열 표처럼 768px은 좁고 1024px은 넓은 레이아웃에 사용
- 모바일 우선 설계:
  - base 스타일을 먼저 작성
  - 이후 `xxs:`, `xs:`, `md:`, `tab:`, `lg:` 순서로 확장

## fontFamily (`--font-*`)

- `font-sans`: Pretendard 우선 UI 폰트 스택
- `font-mono`: 코드/수치 표현용 모노 스택

## colors (`--color-*`)

- 브랜드 팔레트
  - `tangerine` (귤): 라이트 모드 주조. `50..950` + 기본값 `#f97914`
  - `grape` (포도): 다크 모드 주조. `50..950` + 기본값 `#9b4dff`
  - 예: `bg-tangerine-500`, `text-grape-400`, `ring-tangerine`
- 파스텔 팔레트: `pastel-red`, `pastel-magenta`, `pastel-orange`, `pastel-yellow`, `pastel-green`, `pastel-blue`, `pastel-navy`, `pastel-purple`
  - Tailwind 기본 색상명(`red`, `blue` 등)과 충돌하지 않도록 `pastel-` 접두사 사용
  - 각 팔레트는 기본값(`--color-pastel-red` 등)과 `50..950` 스케일 제공
- 기본 텍스트/보더: `grayscale` (라이트=웜 뉴트럴, 다크=포도빛 뉴트럴)
- 상태색: `success`, `warning`, `danger`, `info`
  - `50`, `100`, `500`, `700` 및 기본값 제공
- `@shared/ui` 시맨틱 색상: `background`, `foreground`, `primary`, `secondary`, `muted`, `destructive`, `border`, `input`, `ring`
  - 라이트 `primary`/`ring` → `tangerine`, 다크 → `grape`
- `@shared/ui` 플로팅·오버레이: `popover`, `popover-foreground`, `card`, `card-foreground`, `accent`, `accent-foreground`
  - Dialog, Popover, Select, Combobox 등 `bg-popover` 사용 컴포넌트에 필요
- `@shared/ui` Sidebar: `sidebar`, `sidebar-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border`, `sidebar-ring` 등
- 원색: `pure-red`, `pure-green`, `pure-blue`, `pure-yellow`, `pure-cyan`, `pure-magenta`
  - RGB·CMY 순색 (`#ff0000`, `#00ff00`, `#0000ff` 등). Tailwind 기본·`pastel-*`·상태색과 겹치지 않음
  - 예: `text-pure-red`, `bg-pure-blue`

## fontSize (`--text-*`)

- `xs`부터 `3xl`까지, `--text-*--line-height`로 line-height 함께 정의
- 예: `text-base`, `text-2xl`

## borderRadius (`--radius-*`)

- `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-4xl`, `rounded-pill`
- 권장 용도:
  - 컨트롤/칩: `rounded-pill`
  - 카드: `rounded-2xl`
  - 다이얼로그/강조 섹션: `rounded-3xl` 또는 `rounded-4xl`

## spacing (`--spacing-*`)

- 추가 토큰: `18`, `22`, `26`, `30`, `34`
- 예: `p-18`, `gap-22`

## boxShadow (`--shadow-*`)

- `shadow-soft`: 약한 높이감
- `shadow-card`: 카드형 UI 강조

## maxWidth (`--max-width-*`)

- `max-w-prose`: 긴 본문 텍스트
- `max-w-reading`: 설명/문단 블록
- `max-w-content`: 헤더·푸터·페이지 메인 셸 (88rem)

## minHeight (`--min-height-*`)

- `min-h-screen-safe` → `100dvh`
- 모바일 브라우저 동적 툴바 환경에 유리

## zIndex (`--z-index-*`)

- `z-dropdown`, `z-sticky`, `z-modal`, `z-toast`

## transitionTimingFunction (`--ease-*`)

- `ease-emphasized-in`
- `ease-emphasized-out`
- `ease-standard-productive`

## transitionDuration (`--transition-duration-*`)

- `duration-0`, `duration-400`

## backgroundImage (`--background-image-*`)

- Radial: `bg-radial-pastel-blue`, `bg-radial-pastel-red`, `bg-radial-pastel-purple`, `bg-radial-tangerine`, `bg-radial-grape`
- Linear: `bg-linear-sky`, `bg-linear-sunrise`, `bg-linear-mint`, `bg-linear-tangerine`, `bg-linear-grape`
- Multi-layer: `bg-mesh-soft`, `bg-mesh-tangerine`, `bg-mesh-grape`

## keyframes / animation

- `accordion-down`, `accordion-up`
- `animate-accordion-down`, `animate-accordion-up`
