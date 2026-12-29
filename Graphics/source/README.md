# Kixha's Techtical Series · Graphics 1.7.0

## 화면 설정

데스크탑에서 Graphics를 엽니다. 관리 화면에서 마우스를 올리거나 Tab으로 조작부에 이동하면 설명을 볼 수 있습니다.

- 연결된 디스플레이를 고르면 현재 해상도, 주사율, 배율과 Windows 화면 모드의 픽셀당 비트 수가 표시됩니다. bpp 값은 패널의 채널당 색 깊이와 구분됩니다.
- 해상도와 주사율 조합을 골라 미리 보기를 누릅니다. 드라이버가 지원한다고 보고한 조합만 사용합니다. 확인 창을 닫거나 15초가 지나면 원래 화면 모드로 돌아갑니다. 유지를 누르면 Windows에 저장합니다. 프로필은 이 PC에 해상도와 주사율을 저장하며 불러온 뒤 미리 보기를 눌러야 적용됩니다.
- 밝기 슬라이더는 Windows WMI 밝기를 제공하는 디스플레이에서만 보입니다. 5~100%에서 조정 즉시 반영됩니다. 외장 모니터의 DDC/CI 제어는 지원하지 않습니다.
- 그래픽 프로세서를 바꾸면 해당 장치의 DXGI 전용 메모리와 드라이버 버전, 날짜가 표시됩니다. GPU 할당, HDR, 색 보정 등은 각 버튼으로 Windows 도구에서 설정합니다.
- [디스플레이 모드 열거](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-enumdisplaysettingsw), [모드 검사 및 변경](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-changedisplaysettingsexw), [밝기 조정](https://learn.microsoft.com/windows/win32/wmicoreprov/wmisetbrightness-method-in-class-wmimonitorbrightnessmethods)을 사용합니다.

## 테스트

검사할 모니터로 앱 창을 옮기고 전체 화면을 누릅니다. Esc로 돌아옵니다. 픽셀 검사는 클릭 또는 좌우 화살표로 색을 바꿉니다.

- 불량 픽셀, 검은색·흰색·회색 균일도, 암부와 명부 구분, 명암 계단, 감마 비교, 로컬 디밍
- 회색 및 RGB 그라데이션, 색상환, 채도, 컬러 바, 색차 서브샘플링, 색상 패치, 색 농도
- 1픽셀 격자, 세로선, 화면 비율, 가장자리 잘림, 문자 가독성, 잔상 추적, 스크롤 선명도, 프레임 건너뜀
- 프레임 간격과 WebGL 렌더링에서 앱이 관찰한 최근 최대 240프레임의 평균 간격과 FPS를 기록할 수 있습니다. 창 크기, 배율, VSync와 WebView2의 영향을 받습니다. 다른 25개 항목은 직접 관찰한 결과를 저장합니다. 패널 응답 시간과 색 정확도의 정량 측정에는 별도 계측기가 필요합니다.

## 프리즘 스택

WebGL 2 지원 환경에서 시작을 누르고 블록이 아래층과 겹칠 때 클릭하거나 스페이스바를 누릅니다. 겹치지 않은 조각은 떨어지고 다음 블록은 반대 축을 따라 움직입니다. Esc 또는 P로 멈추거나 재개합니다. 효과음의 기본값은 50%입니다. 최고 층수와 음량은 로컬에 보관됩니다.

## 제품 사진

홈에서는 노트북 모델 또는 데스크탑의 CPU와 외장 GPU, 각 관리 화면에서는 사용 중인 장치의 이름으로 사진을 찾습니다. Windows의 시스템 정보, 장치 트리, 오디오 끝점 이름 및 모니터 EDID에서 정보를 얻습니다. 장치에 따라 Windows가 통합 수신기 이름이나 제품군까지만 보고할 수 있습니다. 본체 내장 장치에는 본체나 제품군 표시가 붙을 수 있습니다. GPU 모델로 제휴 제조사의 보드 외관까지 판별하지는 않습니다.

사진을 누르면 원본 크기에 기반한 확대 화면과 출처가 나타납니다. Mouse는 기존 버튼 테스트 바로가기를 유지하므로 **연결 장치 → 제품 사진**에서 엽니다. 검색할 제조사와 모델명을 보정하거나 로컬 JPG, PNG, WebP 파일을 지정할 수 있습니다. 초기화하면 자동 인식으로 복귀합니다. 사진이 없거나 이름이 불명확하면 다른 이름의 제품으로 자동 대체하지 않습니다. 해상도와 정확성은 원본과 모델 식별 정보에 따라 달라집니다.

- 설정 → 내 PC → 제품 사진 자동 조회를 끄면 새 이미지 조회를 중단합니다. 자동 조회 시 공개 제품 목록을 로컬에서 대조하고 지원 모델은 외부 사이트에서 사진을 가져옵니다. 모델명·모델 코드가 검색어에 포함될 수 있습니다. 직접 입력할 때 일련번호, 개인 이름 등을 넣지 마세요. 입력 기록, 녹음과 사용자가 고른 파일은 검색에 전송하지 않습니다.
- 공개 사진은 사용자별 로컬 캐시에 최대 30일 동안 재사용하고 연결 실패 시 이전 사진을 사용할 수 있습니다. 공통 캐시는 최근 파일 40개까지 유지합니다. 로컬 변경 내용과 검사 결과는 사용자별 WebView2 저장소에 둡니다.
- [RTINGS.com](https://www.rtings.com/), [NVIDIA](https://www.nvidia.com/en-us/geforce/graphics-cards/), [Keychron](https://www.keychron.com/), [ATK](https://www.atk.store/products/vxe-dragonfly-r1-series-wireless-mouse), [Wikimedia Commons](https://commons.wikimedia.org/), [다나와](https://search.danawa.com/) 등의 제품 사진과 상표 권리는 각 소유자에게 있습니다. 조회한 원격 사진은 설치 파일에 새로 포함하지 않습니다.

## 빌드

저장소 전체에서 [Keyboard/source](../../Keyboard/source/)로 이동합니다. .NET 10 SDK와 PowerShell 7에서 `dotnet build Series.csproj -c Release`를 실행합니다. MSI 제작은 WiX 4와 `./build.ps1 -Wix <wix.exe 경로>`를 사용합니다. 공통 호스트가 형제 폴더의 소스를 함께 빌드합니다. 배포용 업데이트 서명 키는 저장소에 포함되지 않습니다.
