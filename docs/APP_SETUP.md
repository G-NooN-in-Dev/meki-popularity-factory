# 새 앱 초기 세팅 가이드

`apps/*`에 새 프로젝트를 추가할 때, 아래 순서로 공통 세팅을 적용합니다.

## 1) 앱 생성

```sh
pnpm dlx create-next-app@latest apps/my-app --ts --app --eslint --tailwind --use-pnpm
```

## 2) 의존성 연결

`apps/<app-name>/package.json`에 workspace 의존성을 추가합니다.

- `@shared/eslint-config`
- `@shared/tailwind-config`
- `@shared/typescript-config`
- 필요 시 `@shared/ui`

## 3) Tailwind/PostCSS 공통화 (v4)

`apps/<app-name>/postcss.config.mjs`

```js
export { default } from '@shared/tailwind-config/postcss'
```

`apps/<app-name>/global.css`

```css
@import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');
@import 'tailwindcss';
@import '@shared/tailwind-config/base.css';

@source '../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}';
```

## 4) ESLint/TypeScript 공통화

- `eslint.config.mjs` → `@shared/eslint-config/next-js`
- `tsconfig.json` → `@shared/typescript-config/nextjs.json` 확장

## 5) 검증

```sh
pnpm --filter <app-name> lint
pnpm --filter <app-name> check-types
pnpm --filter <app-name> dev
```
