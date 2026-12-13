# 2분 수동 테스트 가이드

- **프로젝트 유형** `static_web`. 빌드 없이 `docs/`를 서비스하는 오프라인 정적 웹 앱입니다.
- **로컬 실행** 저장소 루트에서 `python3 -m http.server 8080 -d docs`를 실행하고 `http://localhost:8080/`을 엽니다. 대시보드에서는 1-Click Preview `/preview/tool-nota-yape/`를 엽니다. 두 환경 모두 웹 루트는 `docs/`입니다.
- **자동 검사 (2026-12-13, 로컬 작업 트리)** `node --test tests/*.test.mjs` 38개 통과, `python3 scripts/verify_static.py` 및 JS 14개 구문 검사 통과. 브라우저 수동 검사는 미실행입니다.

브라우저의 새 프로필에서 온라인으로 시작하세요. 기존 저장 이력이 있으면 번호의 끝자리가 달라집니다. 날짜 `2026-12-13`은 브라우저의 날짜 입력 형식에 맞춰 지정하세요.

- [ ] **예제와 안내 문구** `Probar con un ejemplo`을 누릅니다. `Caja de alfajores` 2개 × `15.00`, `Brownie de chocolate` 1개 × `8.50`, `Subtotal` S/ 38.50, `Delivery` S/ 5.00, `Total` S/ 43.50이 표시됩니다. 미리보기에 Yape 데모 QR이 보이고, 화면에 기기 내 저장 안내와 `Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)`가 표시됩니다.
- [ ] **계산과 잘못된 수량** `Tipo de descuento`를 `Porcentaje`, `Valor del descuento`를 `10`, `IGV`를 `Más IGV`, `Tasa de IGV (%)`를 `18`로 설정합니다. 할인 −S/ 3.85, IGV S/ 6.24, 합계 S/ 45.89가 표시됩니다. `Monto fijo`에 `100`을 입력하면 할인은 −S/ 38.50, 합계는 S/ 5.00입니다. 첫 품목의 `Cantidad`를 `0`으로 바꾸면 `Revisa la fecha, los productos y los montos para ver tu documento.`가 뜨고 PNG·PDF·저장 버튼이 비활성화됩니다. `Probar con un ejemplo`을 다시 누르면 합계 S/ 43.50과 버튼이 복구됩니다.
- [ ] **PNG와 PDF** `Plantilla`를 `Moderno WhatsApp`에서 `Clásico Bodega`로 바꾸면 디자인이 바뀝니다. `Descargar PNG`로 받은 `NV-borrador.png`의 너비는 1080px입니다. `Imprimir o guardar PDF`를 누르고 시스템 인쇄창에서 PDF로 저장합니다. 두 파일에 두 품목, S/ 43.50, 데모 QR, `Tus ventas, logo y código QR se guardan solo en tu dispositivo.` 및 첫 항목의 SUNAT 안내가 표시됩니다. PDF에는 문서만 인쇄됩니다.
- [ ] **판매 저장 및 복원** `Fecha`에 `2026-12-13`, `Cliente (opcional)`에 `=1+1`을 입력하고 `Guardar en el historial`을 누릅니다. 새로고침 후 `Historial`에 `NV-2026-0001`과 S/ 43.50이 남습니다. 해당 행의 `Cargar`를 누르면 두 품목과 고객명 `=1+1`이 복원됩니다.
- [ ] **견적과 월별 CSV** `Tipo de documento`를 `Cotización`으로 바꿉니다. `Cotización referencial — Documento no tributario`가 표시되고, `Guardar en el historial`로 저장하면 `COT-2026-0001`이 생깁니다. `Filtrar por mes`를 `2026-12`로 맞추고 `Exportar ventas a CSV (2026-12)`를 누릅니다. `ventas-2026-12.csv`를 텍스트 편집기로 열면 헤더 아래 판매 행 `NV-2026-0001` 한 건에 총액 `43.50`과 고객 셀 `'=1+1`이 있고 견적 행은 없습니다.
- [ ] **macOS Safari 인쇄 취소 (`fb-20261213-130600`)** Safari에서 `Probar con un ejemplo`을 누르고 `Cliente (opcional)`에 `QA Safari`를 입력한 뒤 `Delivery`를 `7.00`으로 바꿉니다. 저장 버튼을 누르지 않은 상태에서 `Imprimir o guardar PDF`를 누르고 인쇄창에서 `취소`(`Cancel`)를 선택합니다. 창만 닫히고 같은 탭에 `QA Safari`, `Delivery` S/ 7.00, `Total` S/ 45.50이 유지되면 Pass입니다. Safari에서 페이지가 새로고침되거나 입력값이 사라지면 Fail입니다. `FEEDBACK.md`의 제보를 확인하는 항목입니다.
- [ ] **오프라인 재실행** 판매·견적을 저장한 브라우저에서 서비스 워커가 활성화된 뒤 개발자 도구의 네트워크를 `Offline`으로 설정하고 일반 새로고침을 합니다. `Probar con un ejemplo`을 누르면 S/ 43.50과 데모 QR이 보이고, `Descargar PNG`가 작동하며 기존 판매·견적이 `Historial`에 남습니다. 확인 후 네트워크를 복원합니다.

**판정** 7개 결과가 모두 일치하면 Pass, 예상 결과와 하나라도 다르면 Fail입니다. Safari 등 환경을 준비하지 못한 항목은 미검증으로 기록합니다. 데모 QR 검수 범위는 화면과 파일의 표시 여부입니다.
