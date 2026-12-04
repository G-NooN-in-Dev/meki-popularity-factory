# AGENTS.md

이 레포에서 작업하는 AI 에이전트를 위한 **인덱스**입니다.

## 문서 링크

| 주제               | 문서                                                                       |
| ------------------ | -------------------------------------------------------------------------- |
| 제품·실행          | [`README.md`](README.md)                                                   |
| web 앱             | [`apps/web/README.md`](apps/web/README.md)                                 |
| 신규 앱 세팅       | [`docs/APP_SETUP.md`](docs/APP_SETUP.md)                                   |
| `@shared/ui`       | [`packages/ui/README.md`](packages/ui/README.md)                           |
| Tailwind 공통 설정 | [`packages/tailwind-config/README.md`](packages/tailwind-config/README.md) |

## 한 줄 원칙

- 응답·문서는 한글 우선, 변경은 작게, 관련 린트/타입을 확인합니다.
- 패키지 매니저는 `pnpm`, 앱 단위 실행은 `turbo --filter`, 공통 설정은 `@shared/*`를 재사용합니다.
- UI는 `@shared/ui`를 우선 재사용합니다.
- 비밀값·토큰은 커밋·문서화하지 않습니다.
- Next.js API는 `node_modules/next/dist/docs/`를 확인한 뒤 작성합니다.
