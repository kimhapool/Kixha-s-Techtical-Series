# Kixha's Techtical Series · Keyboard 1.2.0

## 설치와 관리

Windows 10 또는 11 x64와 WebView2 Runtime이 필요합니다. MSI를 실행하면 현재 사용자의 시작 메뉴에 앱이 등록됩니다. 설정 → 앱 → 설치된 앱에서 제거할 수 있습니다. 앱을 제거해도 적용한 Windows 설정은 유지됩니다. 적용 전에 원래 값을 프로필로 저장하면 복원하기 편합니다.

홈에서 Keyboard를 엽니다. 관리에서 값 변경 → Windows에 적용 → 변경값 확인 → 적용을 누릅니다. 직전 설정 복원으로 이전 값을 불러온 후 한 번 더 적용합니다. 고정 키, 필터 키, 토글 키, 마우스 키의 단축키와 피드백은 Windows 버전과 접근성 정책의 영향을 받습니다. 키보드 배열은 화면 표시용입니다. 프로필은 Windows 설정 29개를 저장하며 불러온 후 적용이 필요합니다. 반복 대기는 키를 계속 누를 때 첫 글자와 자동 반복 시작 사이의 시간입니다. 반복 속도는 이후 글자가 반복되는 빈도를 조절합니다.

## 시작과 키보드 자동 선택

- 시작할 때 로고와 제품명이 나타납니다. 클릭이나 키 입력, 휠로 건너뜁니다. 설정 → 시작 애니메이션 → 다시 보기에서 재생할 수 있습니다. 동작 효과를 끄거나 Windows에서 애니메이션을 줄이면 연출이 생략됩니다.
- 약 1.8초마다 장치 목록을 확인합니다. 새 외장 키보드를 우선하고 마지막 외장 키보드가 분리되면 노트북 내장 배열로 돌아옵니다. 관리에서 외장 키보드 버튼을 누르면 다른 외장 장치를 선택할 수 있습니다.
- 장치명, USB 식별자, 보고된 키 수와 노트북 모델로 13개 배열 중 하나를 추정합니다. 수신기 공유, 무선 장치의 절전, 식별자가 같은 제품이나 특수 배열에서는 다를 수 있습니다. 배열 메뉴에서 직접 고른 값은 해당 기기에 저장됩니다. 자동을 선택하면 이 지정을 지웁니다. Windows 입력 언어와 실제 키 동작은 유지됩니다.
- OMEN 16-ap1 내장 배열은 Fn과 전원까지 101개를 표시하며 전체 키 확인 목표는 99개입니다. 외장 연결과 분리 전환은 모의 장치 정보로 확인했습니다.

## 테스트

테스트 상단에서 전체 키 입력, KPS 테스트와 타자 연습을 바로 열 수 있습니다. 미리 보이는 키보드는 현재 선택한 배열입니다. 테스트 검색에 이름 일부를 입력하면 관련 항목만 남습니다. 검색어를 지우면 28개가 다시 표시됩니다. 오른쪽 위 시계 모양 버튼에서 테스트 기록을 엽니다.

- 전체 키 입력에서 파랑은 누르는 중, 민트는 확인한 키입니다. Ctrl + Shift + P 또는 일시정지로 입력 캡처를 멈춥니다. Windows가 전달하지 않는 Fn, 보안 단축키와 일부 한영 전환 키는 감지되지 않을 수 있습니다.
- KPS는 최초 입력부터 지정 시간 동안 자동 반복을 제외한 누름 횟수를 경과 초로 나눕니다. 최고 1초는 최근 1초 범위의 최댓값입니다. 지구력은 30초 측정을 전반과 후반으로 나눕니다. 중간에 결과를 저장하면 그 시점까지의 측정값이 기록됩니다.
- 채터링은 같은 키를 뗀 직후 설정한 시간보다 빨리 다시 누른 경우를 집계합니다. 실제 고장 판정에는 별도 확인이 필요합니다. 좌우 사용 비율은 문자·숫자와 일부 기호의 표준 손 구역을 기준으로 계산합니다.
- 리듬은 연속 Space 간격과 목표 박자 사이의 오차를 측정합니다. 반응 속도는 화면 색이 바뀐 뒤 Space를 누릅니다. 동시 타격 편차는 F와 J의 입력 시각 차이를 잽니다.
- 타자 연습은 한글 음절을 초성, 중성, 종성 기준으로 환산합니다. 정확도는 현재 입력 문자열의 같은 위치에서 일치하는 문자 비율입니다. 1초보다 짧은 구간은 1초로 계산합니다.

## 저장 및 네트워크

설정·프로필·사진과 최대 250건의 결과는 사용자별 WebView2 저장소에 보관됩니다. 입력 이벤트와 연습 문장은 기록으로 저장하지 않습니다. 결과는 기록 화면에서 CSV로 내보내거나 삭제합니다. 앱 창을 벗어나면 진행 중인 테스트가 일시정지됩니다. 계정이나 Firebase는 사용하지 않습니다.

GitHub의 배포 정보를 시작 시와 실행 중 4시간마다 확인합니다. 서명과 SHA-256을 확인한 상위 버전 MSI를 앱 종료 시 설치합니다. 네트워크 실패 시 다음 점검에서 재시도합니다. Windows가 설치를 차단하거나 WebView2가 없으면 사용자 조치가 필요할 수 있습니다. 업데이트 파일은 %LOCALAPPDATA%\KixhaSeries\Updates에 보관합니다.

내장 사진이 없는 노트북에서 직접 지정한 사진이 없으면 모델명으로 Wikimedia Commons에 제품 사진을 요청합니다. 일련번호와 입력 내역은 보내지 않습니다. 모델명과 제목, 해상도, 파일 형식, 라이선스 조건이 맞지 않으면 직접 사진을 선택할 수 있습니다. 외장 그래픽은 Windows 어댑터 이름으로 판별하므로 일부 구형 또는 특수 모델에서 판별이 다를 수 있습니다.

## 빌드

.NET 10 SDK와 PowerShell 7에서 `dotnet build Series.csproj -c Release`로 빌드합니다. WiX Toolset 4.0.6을 설치한 환경에서 `.\build.ps1 -Wix <wix.exe 경로>`로 dist에 MSI를 생성합니다. 소스의 Version을 올리면 같은 UpgradeCode로 새 버전이 만들어집니다. 배포용 -PublishFeed는 원래 배포자의 로컬 Windows CNG 키가 필요합니다. 개인 키는 저장소에 포함하지 않습니다. 별도 배포 시 업데이트 주소와 검증키를 교체하세요.

## 리소스

Pretendard 1.3.9, Lucide 1.96 및 WebView2 고지는 ui 폴더의 각 라이선스 파일에 있습니다. 제조사 표식은 [Simple Icons](https://simpleicons.org/)를 사용했습니다. 제품 사진과 상표의 권리는 각 소유자에게 있습니다.

- [HP HyperX OMEN 16](https://www.hp.com/us-en/shop/pdp/hyperx-omen-gaming-laptop-16z-ap100-16-cq3c9av-1)
- [AMD Ryzen](https://www.amd.com/en/products/processors/desktops/ryzen.html), [Intel Core 사진 제공 TechPowerUp](https://www.techpowerup.com/cpu-specs/images/chips/3269-front.jpg)
- [NVIDIA GeForce](https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070-family/), [ASRock Radeon](https://www.asrock.com/Graphics-Card/photo/Radeon%20RX%207800%20XT%20Challenger%2016GB%20OC%28M1%29.png), [ASRock Arc](https://www.asrock.com/Graphics-Card/photo/Intel%20Arc%20B580%20Challenger%2012GB%20OC%28M1%29.png)
- [입력 테스트 참고](https://keytest.co.kr/), [Windows 설정 API](https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-systemparametersinfow)
- [VIA 키보드 자료](https://github.com/the-via/keyboards)에서 USB 제품 식별자와 대략적인 배열 구분을 추출했습니다. 797개 식별자가 있으며 실제 키 위치는 제품 옵션에 따라 다를 수 있습니다.
