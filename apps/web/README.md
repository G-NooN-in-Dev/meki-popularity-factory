# web

`meki-popularity-factory`의 Next.js 앱입니다. 기획 확정 전 골격만 유지합니다.

## 실행

```sh
# 레포 루트에서
pnpm turbo dev --filter=web
```

## 구조

| 경로          | 역할                           |
| ------------- | ------------------------------ |
| `app/`        | App Router 페이지·레이아웃     |
| `components/` | 앱 전용 UI                     |
| `features/`   | 도메인 기능 단위               |
| `hooks/`      | 앱 전용 훅                     |
| `libs/`       | 상수·로더·헬퍼                 |
| `utils/`      | 순수 유틸                      |
| `global.css`  | Tailwind + `@shared` 토큰 연결 |

공통 UI는 `@shared/ui`를 사용합니다.
