# web

`meki-popularity-factory`의 Next.js 앱입니다. 기획 확정 전 골격만 유지합니다.

## 실행

```sh
# 레포 루트에서
pnpm turbo dev --filter=web
```

## 환경 변수

`apps/web/.env.example`을 참고해 `.env.local`을 만듭니다. Neon URL은 서버 전용이며 클라이언트 코드에 넣지 않습니다.

- `DATABASE_URL` — 앱 쿼리 (pooled 권장)
- `DATABASE_URL_UNPOOLED` — Drizzle 마이그레이션용 direct URL

DB 접근은 `libs/db.server.ts`의 `getDb()`을 Server Action / Route Handler에서만 사용합니다. 스키마는 `libs/db/schema.ts`입니다.

```sh
pnpm --filter web db:generate   # 스키마 → SQL 마이그레이션
pnpm --filter web db:migrate    # 마이그레이션 적용
pnpm --filter web db:studio     # Drizzle Studio
```

Vercel 배포 시 `build`가 `db:migrate`에 의존하므로, 해당 환경에 주입된 `DATABASE_URL` / `DATABASE_URL_UNPOOLED`로 마이그레이션이 자동 적용됩니다.

## 구조

| 경로          | 역할                                      |
| ------------- | ----------------------------------------- |
| `app/`        | App Router 페이지·레이아웃                |
| `components/` | 앱 전용 UI                                |
| `features/`   | 도메인 기능 단위                          |
| `hooks/`      | 앱 전용 훅                                |
| `libs/`       | 상수·로더·헬퍼 (`.server.ts` = 서버 전용) |
| `utils/`      | 순수 유틸                                 |
| `global.css`  | Tailwind + `@shared` 토큰 연결            |

공통 UI는 `@shared/ui`를 사용합니다.
