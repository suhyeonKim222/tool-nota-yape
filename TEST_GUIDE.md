# 2분 수동 테스트 가이드

- **유형** `static_web` · `docs/`를 그대로 제공하는 오프라인 정적 웹 앱입니다.
- **로컬 실행** 저장소 루트에서 `python3 -m http.server 8080 -d docs`를 실행한 뒤 `http://localhost:8080/`을 엽니다. 대시보드의 1-Click Preview는 `/preview/tool-nota-yape/`입니다.
- **자동 검사** 2026-12-13 로컬 작업 트리에서 `node --test tests/*.test.mjs` 38개 통과, JavaScript 14개 구문 검사 및 `python3 scripts/verify_static.py` 통과. 아래 브라우저 검사는 미실행입니다.

온라인 상태에서 저장 이력이 없는 브라우저 프로필로 1–5번을 순서대로 진행합니다. 6–7번은 Safari와 오프라인 환경에서 추가로 확인합니다.

- [ ] **1. 예제** `Probar con un ejemplo`을 누릅니다. `Caja de alfajores` 2개 × S/ 15.00, `Brownie de chocolate` 1개 × S/ 8.50, `Subtotal` S/ 38.50, `Delivery` S/ 5.00, `Total` S/ 43.50과 Yape 데모 QR이 보입니다. 화면에 기기 내 저장 안내와 `Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)`가 표시됩니다.
- [ ] **2. 계산과 입력 오류** `Tipo de descuento` → `Porcentaje`, `Valor del descuento` → `10`, `IGV` → `Más IGV`, `Tasa de IGV (%)` → `18`로 설정하면 할인 −S/ 3.85, IGV S/ 6.24, 합계 S/ 45.89입니다. `Monto fijo`와 할인값 `100`을 선택하면 할인은 −S/ 38.50, 합계는 S/ 5.00입니다. 첫 품목의 `Cantidad`에 `0`을 넣으면 `Revisa la fecha, los productos y los montos para ver tu documento.`가 표시되고 내보내기·저장 버튼이 비활성화됩니다. `Probar con un ejemplo`으로 복구합니다.
- [ ] **3. PNG와 PDF 페이지 넘김** `Plantilla` → `Clásico Bodega`로 바꾸면 디자인이 바뀌고, `Descargar PNG`는 너비 1080px의 `NV-borrador.png`를 저장합니다. `Nota para el cliente (opcional)`에 `Entrega de prueba.`를 줄마다 한 번씩 총 12줄 입력합니다. `Imprimir o guardar PDF`로 A4 인쇄 미리보기를 열고 PDF로 저장합니다. **정확히 1페이지**에 두 품목, S/ 43.50, 데모 QR, 마지막 안내 문구까지 잘리지 않고 들어가야 합니다. PNG와 PDF 모두 1번의 SUNAT 안내와 `Tus ventas, logo y código QR se guardan solo en tu dispositivo.`를 포함해야 합니다. 빈 2페이지나 하단 잘림도 Fail입니다 (`fb-20261213-130735`).
- [ ] **4. 판매 저장과 복원** `Fecha`에 `2026-12-13`, `Cliente (opcional)`에 `=1+1`을 입력하고 `Guardar en el historial`을 누릅니다. 새로고침 후 `Historial`에 `NV-2026-0001`과 S/ 43.50이 남습니다. 해당 행의 `Cargar`를 누르면 두 품목과 고객명 `=1+1`이 복원됩니다.
- [ ] **5. 견적과 월별 CSV** `Tipo de documento` → `Cotización`으로 바꾸면 `Cotización referencial — Documento no tributario`가 표시됩니다. `Guardar en el historial`로 저장하면 `COT-2026-0001`이 생깁니다. `Filtrar por mes` → `2026-12`에서 `Exportar ventas a CSV (2026-12)`를 누릅니다. `ventas-2026-12.csv`를 텍스트 편집기로 열면 헤더와 판매 행 한 건이 있고 그 행에 `NV-2026-0001`, 총액 `43.50`, 고객 셀 `'=1+1`이 있습니다.
- [ ] **6. macOS Safari 인쇄 취소** Safari에서 `Probar con un ejemplo`을 누르고 `Cliente (opcional)`에 `QA Safari`, `Delivery`에 `7.00`을 입력합니다. 저장하기 전에 `Imprimir o guardar PDF`를 누르고 시스템 인쇄창에서 `취소`(`Cancel`)를 선택합니다. 새로고침 없이 같은 탭에 `QA Safari`와 합계 S/ 45.50이 유지되어야 합니다 (`fb-20261213-130600`).
- [ ] **7. 오프라인 재실행** 4–5번을 진행한 브라우저에서 서비스 워커가 활성화된 뒤 네트워크를 오프라인으로 전환하고 일반 새로고침합니다. `Probar con un ejemplo`을 누르면 S/ 43.50과 데모 QR이 보이고 `Descargar PNG`가 작동하며 판매·견적이 `Historial`에 남습니다. 확인 후 네트워크를 복원합니다.

**판정** 해당 환경에서 모든 예상 결과가 일치하면 Pass, 하나라도 다르면 Fail입니다. 실행하지 못한 항목은 미검증으로 기록합니다. 데모 QR은 표시 상태만 확인합니다.
