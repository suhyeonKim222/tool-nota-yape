# 2분 수동 테스트 가이드

- **프로젝트 유형** `static_web`. 빌드 없이 `docs/`를 서비스하는 오프라인 정적 웹 앱입니다.
- **실행** 저장소 루트에서 `python3 -m http.server 8080 -d docs` 한 줄을 실행하고 `http://localhost:8080/`을 엽니다. 대시보드 1-Click Preview 주소는 `/preview/tool-nota-yape/`입니다.
- **자동 검사 결과 (2026-12-13, 로컬 작업 트리)** `node --test tests/*.test.mjs` 38개 통과, `python3 scripts/verify_static.py` 통과(JS 14개 구문 검사 포함). 아래 브라우저 수동 검사는 미실행입니다.

브라우저의 새 프로필에서 온라인으로 시작하세요. 기존 저장 이력이 있으면 번호의 끝자리가 달라집니다. 날짜 `2026-12-13`은 브라우저의 날짜 입력 형식에 맞춰 지정하세요.

- [ ] **예제와 안내 문구** `Probar con un ejemplo`을 누릅니다. `Caja de alfajores` 2개 × `15.00`, `Brownie de chocolate` 1개 × `8.50`, `Subtotal` S/ 38.50, `Delivery` S/ 5.00, `Total` S/ 43.50이 표시됩니다. 미리보기에 Yape 데모 QR이 보이고, 화면에 기기 내 저장 안내와 `Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)`가 표시됩니다.
- [ ] **할인과 IGV** `Tipo de descuento`를 `Porcentaje`, `Valor del descuento`를 `10`, `IGV`를 `Más IGV`, `Tasa de IGV (%)`를 `18`로 설정합니다. 할인 S/ 3.85, IGV S/ 6.24, 합계 S/ 45.89가 표시됩니다. 할인 유형을 `Monto fijo`, 값을 `100`으로 바꾸면 할인은 S/ 38.50으로 제한되고 합계는 배송비 S/ 5.00입니다. 다음 단계 전에 `Probar con un ejemplo`을 다시 누릅니다.
- [ ] **PNG와 PDF** `Plantilla`를 `Clásico Bodega`로 바꿔 미리보기 디자인이 바뀌는지 확인합니다. `Descargar PNG`로 받은 `NV-borrador.png`는 너비 1080px입니다. `Imprimir o guardar PDF`를 눌러 브라우저의 PDF 저장을 선택합니다. 두 결과물에 품목, S/ 43.50, 데모 QR, 기기 내 저장 안내와 SUNAT 증빙으로 사용할 수 없다는 문구가 표시되고 PDF에는 편집 버튼이 보이지 않습니다.
- [ ] **판매 저장 및 복원** `Fecha`에 `2026-12-13`, `Cliente (opcional)`에 `=1+1`을 입력하고 `Guardar en el historial`을 누릅니다. 새로고침 후 `Historial`에 `NV-2026-0001`과 S/ 43.50이 남습니다. 해당 행의 `Cargar`를 누르면 두 품목과 고객명 `=1+1`이 복원됩니다.
- [ ] **견적과 월별 CSV** `Tipo de documento`를 `Cotización`으로 바꿉니다. `Cotización referencial — Documento no tributario`가 표시되고, `Guardar en el historial`로 저장하면 `COT-2026-0001`이 생깁니다. `Filtrar por mes`를 `2026-12`로 맞추고 `Exportar ventas a CSV (2026-12)`를 누릅니다. `ventas-2026-12.csv`를 텍스트 편집기로 열면 헤더 아래 판매 행 `NV-2026-0001` 한 건에 총액 `43.50`과 고객 셀 `'=1+1`이 있고 견적 행은 없습니다.
- [ ] **잘못된 수량** `Probar con un ejemplo`을 다시 누르고 첫 품목의 `Cantidad`를 `0`으로 바꿉니다. `Revisa la fecha, los productos y los montos para ver tu documento.`가 뜨고 PNG·PDF·저장 버튼이 비활성화됩니다. 수량을 `2`로 되돌리면 합계 S/ 43.50과 버튼이 복구됩니다.
- [ ] **오프라인 재실행** 개발자 도구에서 서비스 워커가 활성화된 것을 확인한 뒤 네트워크를 `Offline`으로 설정하고 일반 새로고침을 합니다. `Probar con un ejemplo`으로 S/ 43.50과 데모 QR이 다시 표시되고, `Descargar PNG`가 작동하며 기존 판매·견적이 `Historial`에 남습니다. 확인 후 네트워크를 복원합니다.

**판정** 7개 결과가 모두 일치하면 Pass입니다. 금액·번호·안내 문구가 다르거나 파일 출력, 저장 복원, 입력 차단, 오프라인 재실행 중 하나라도 실패하면 Fail입니다. 실행 환경 제약으로 확인하지 못한 항목은 미검증으로 기록합니다. 데모 QR은 결제 기능 검증에 사용하지 않습니다.
