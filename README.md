# meki-popularity-factory

기획 준비 중인 프로젝트입니다. meki-guild와 동일한 **pnpm + Turborepo** 골격으로 시작합니다.

## 기술 스택

- **앱:** Next.js 16 (App Router), React 19 + React Compiler
- **모노레포:** pnpm + Turborepo
- **UI:** `@shared/ui` (Base UI / shadcn 스타일), Tailwind CSS v4
- **DB:** Neon Postgres + Drizzle ORM (`@neondatabase/serverless`, 서버 전용)
- **배포:** Vercel (예정)

## 모노레포 구성

| 경로                         | 역할                     |
| ---------------------------- | ------------------------ |
| `apps/web`                   | Next.js 앱               |
| `packages/ui`                | 공용 UI (`@shared/ui`)   |
| `packages/tailwind-config`   | Tailwind v4 토큰·PostCSS |
| `packages/eslint-config`     | 공용 ESLint              |
| `packages/typescript-config` | 공용 TypeScript          |

## 로컬 실행

```sh
pnpm install
pnpm dev
# 또는 앱만
pnpm turbo dev --filter=web
```

```sh
pnpm build
pnpm lint
pnpm check-types
```
