# BRIEF.md — Cotizador & Nota de Venta con QR (Yape / Plin)

## 1. Project Name & One-Line Summary / 프로젝트명 및 한 줄 요약
- **Project Slug (`name`)**: `tool-nota-yape`
- **Track (`kit` | `mvp` | `scan` | `tool`)**: `tool`
- **One-Line Pitch / 한 줄 요약**:
  - 페루·중남미 소상공인이 WhatsApp 주문 시 10초 만에 스페인어 견적서/영수증 이미지(PNG)와 내 Yape/Plin 결제 QR을 합쳐 공유하는 100% 오프라인 정적 웹 도구
  - Zero-server, mobile-first web tool for LATAM micro-sellers to generate clean Spanish sales receipts/quotes (`Nota de Venta` / `Cotización`) with their Yape/Plin QR embedded as a WhatsApp-ready PNG or PDF.

## 2. Problem & Target Users / 해결하려는 문제 및 타겟 사용자
- **Target Users / 주요 사용자**:
  - 페루 및 중남미의 WhatsApp/Instagram/TikTok 기반 1인 소상공인, 홈베이킹·의류·배달 소규모 판매자, 동네 잡화점(Bodega) 운영자.
- **Core Problem / 핵심 문제**:
  - 매번 주문이 들어올 때마다 카톡/WhatsApp 채팅창에 품목과 총액을 수기로 적고 결제 QR 사진을 따로 보내야 해 번거롭고 계산 실수가 잦음.
  - 기존 POS/전자영수증 앱은 월 구독료가 비싸거나 SUNAT 연동·회원가입이 복잡해 간단한 비공식 거래 영수증(`Nota de Venta`) 용도로는 과함.

## 3. Core Features & MVP Scope / 핵심 기능 및 MVP 범위
1. **Feature 1 (핵심 로직 / Core Logic)**:
   - 품목명·수량·단가·할인·배송비(`Delivery`) 입력 시 소계/총액 자동 계산(PEN `S/` 기본, USD/COP/MXN 전환 가능), 영수증 번호 자동 채번, 세금 포함/미포함 선택.
   - 순수 JavaScript 계산·포맷팅 엔진을 UI와 분리해 단위 테스트 가능하게 구성.
2. **Feature 2 (인터페이스 / CLI or UI)**:
   - 모바일 화면 최적화 1페이지 스페인어 UI: 매장명·연락처·로고·Yape/Plin 결제 QR 이미지 업로드(브라우저 내 압축 저장).
   - HTML5 Canvas 기반 고해상도 영수증 이미지(PNG) 실시간 미리보기 + 원클릭 다운로드 / Web Share API(WhatsApp 바로 공유) / 인쇄용 PDF 출력.
   - 무료 기본 템플릿 2종 + 프리미엄 스킨(컬러/배지) 구조 분리(추후 Hotmart 라이선스 키 잠금 해제 확장 포인트 마련).
3. **Feature 3 (데이터 / 내보내기 / 패키징)**:
   - 100% 브라우저 `localStorage` 기반: 자주 파는 상품 카탈로그 저장, 매장 프로필 유지, 최근 발행 영수증 이력 조회 및 월별 매출 CSV 내보내기.
   - GitHub Pages / Cloudflare Pages에 즉시 배포 가능한 정적 번들(`docs/`).
- **Out of Scope (이번 MVP에서 제외할 항목)**:
  - 백엔드 서버, 회원가입/로그인, SUNAT 공식 전자세금계산서(`Boleta/Factura Electrónica`) API 연동, 실시간 결제 게이트웨이.

## 4. Tech Stack & Constraints / 기술 스택 및 제약 조건
- **Language & Runtime / 언어 및 런타임**: Zero-build Vanilla HTML5, CSS3, ES Modules JavaScript (PWA Manifest + Service Worker 오프라인 캐싱 포함), 테스트는 `node --test` 또는 Python 단위/정적 검증 스크립트.
- **Zero-Cost & Privacy Constraints / 무과금·보안 제약**:
  - 유료 외부 API, 외부 CDN 의존성, 유료 호스팅 전면 금지 ($0 budget, 100% client-side).
  - 사용자의 매출·QR 이미지는 서버로 절대 전송하지 않으며 로컬 브라우저에만 저장됨을 UI에 명시.
  - 비공식 내부 거래용 영수증(`Documento no tributario / Nota de Venta`)임을 하단에 명시.
- **Target Human Language for Product UI / 제품 UI 언어**:
  - 코드/커밋/테스트는 English, 제품 UI 및 영수증 문구는 자연스러운 페루/LATAM Spanish (`S/`, `Yape`, `Plin`, `Cotización`, `Nota de Venta`), 개발 리포트는 Korean.

## 5. Desired Development Phases / 희망 개발 단계 (비차단 체크포인트 단위)
- **Phase 1 — Core Calculation & Receipt Model + Unit Tests (핵심 계산·모델 및 단위 테스트)**:
  - 금액/할인/배송비/다중 통화 계산 엔진, 영수증 번호 채번, CSV 직렬화, 입력 검증 순수 모듈 및 자동 단위 테스트 구현.
- **Phase 2 — Mobile-First Spanish UI, Canvas PNG Renderer & LocalStorage (UI, 이미지 생성기 및 로컬 저장)**:
  - 스페인어 입력 폼, Yape/Plin QR 이미지 로컬 로드 및 Canvas 영수증 PNG 렌더링, 상품 카탈로그·이력 `localStorage` 연동, 인쇄용 PDF 스타일.
- **Phase 3 — Offline PWA, Native-Review Copy Sheet & GitHub Pages Packaging (PWA, 스페인어 검수표 및 배포 문서)**:
  - 오프라인 PWA 지원, 현지 지인 스페인어 문구 검수용 `SPANISH_COPY_CHECKLIST.md`, GitHub Pages(`docs/`) 배포 설정 및 `README.md`.

## 6. Verification & Done Criteria / 검증 및 완료 기준
- **Automated Verification Commands / 자동 검증 명령어**:
  - `node --test tests/*.test.mjs` (Node 미지원 환경 시 Python 정적/로직 검증 포함) 및 HTML/JS 구문·링크 무결성 검사 스크립트 통과.
- **2-Minute Human Smoke Check / 2분 수동 확인 포인트**:
  - `python3 -m http.server 8080 -d docs` 실행 후 모바일 화면 크기로 접속해 품목 2개 + 샘플 QR을 넣고 영수증 PNG 이미지가 깨짐 없이 다운로드되는지 육안 확인.
