# Footpath Link

커뮤니티에서 만든 비공식 연동 도구이며 **Stryd와 제휴 관계가 없고 Stryd의 승인이나 지원을 받지 않습니다**.

**단일 풋팟 전용입니다. Stryd Duo는 아직 테스트하지 않았습니다.**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[macOS용 다운로드](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [소스에서 빌드](../README.md#build-from-source)

Footpath Link는 러닝 후 발의 움직임을 3D로 살펴볼 수 있는 독립적인 Mac 앱입니다. 로컬 분석에는 계정이 필요하지 않습니다.

**1.2** · [접지 및 피로 분석과 신발 설정](contact.md) · [14개 모델과 19개 프리셋](shoes.md)

1.1 버전은 익명 엘리트 러너의 9개 주기를 겹쳐 보여 줍니다. 실명 선수 4명의 경기 측정값은 별도 표에 표시됩니다. [출처 및 방법](comparison.md).

## 시작하기

1. macOS 13 이상을 사용하는 Apple Silicon 또는 Intel Mac에서 ZIP을 풀고 앱을 응용 프로그램 폴더로 옮기세요. 이 버전은 애드혹 서명만 적용했으며 Apple 공증을 받지 않았습니다. 실행이 차단되면 소스에서 직접 빌드할 수 있습니다.
2. 오른쪽 위에서 한국어를 선택하세요. **예시 데이터 보기**를 누르면 합성 데이터로 기능을 살펴볼 수 있습니다.
3. 러닝을 마친 후 다른 기기와의 블루투스 연결을 끊고 본인 소유의 풋팟을 Mac 가까이에서 움직여 깨우세요. 식별용 ANT+ ID를 입력한 뒤 **기록 가져오기**를 누르고 블루투스 사용을 허용하세요. 기록은 Bluetooth Low Energy로 전송됩니다. 풋팟에 남아 있는 기록만 읽을 수 있으며 삭제 명령은 보내지 않습니다.
4. **.footdata 열기**로 기존 파일을 불러오세요. **저장 폴더**에서 원본을 확인할 수 있습니다. 전송이 중단된 `.partial` 파일은 열 수 없습니다.
5. 시간 구간을 고르고 궤적을 드래그해 회전하거나 파워 그래프에서 한 점을 눌러 해당 주기를 확인하세요. CSV로 내보낼 수 있습니다. **보고서 저장**으로 만든 HTML에는 선택한 구간의 데이터, 시간과 이미 생성한 피드백이 포함되므로 공유 시 주의하세요.

**CSV 대조**에는 한 번의 러닝을 초 단위로 기록한 `UTC`(시간대가 포함된 ISO 8601)와 `power_W` 열이 필요합니다. 마지막 행에 누적 거리 `distance_m`가 있으면 1km 이상인 기록만 대조합니다. 시간 차이는 앞뒤 5분 이내에서 찾습니다. 한 개의 풋팟으로 추정한 궤적이므로 양발의 차이는 판단할 수 없습니다.

## 러닝 자세 피드백

비슷한 속도에서 초반과 후반의 표본이 충분할 때 사용할 수 있습니다. **통계 미리보기**로 내용을 확인한 뒤 **피드백 생성**을 누르고 전송을 승인하세요. 예시 데이터에서는 사용할 수 없습니다.

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)**는 이 Mac의 기존 ChatGPT 로그인을 사용합니다. `codex login status`로 확인하세요.
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)**에서는 이용 가능한 모델을 선택하고 매번 Mac의 보안 입력란에 본인의 API 키를 입력하세요. 앱에 키가 저장되지 않습니다.

선택한 서비스에는 정해진 지시문과 수치 요약만 보냅니다. 원본 궤적, 날짜, 기기 ID는 제외됩니다. 요금이나 사용 한도가 적용될 수 있습니다. 피드백은 러닝을 마친 뒤 참고용으로 사용하세요.

![Footpath Link · Demo](preview.png)
