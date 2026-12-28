# 가람 타운 이야기 (GTY)

바닷가 도시 가람시를 자유롭게 돌아다니는 3D 오픈월드 게임입니다. (Three.js)
배달 기사 한누리가 되어 사라진 시장 간판을 되찾으세요.

## 실행
바로 하기: https://korean568.github.io/garam-town/

내려받아서 할 때는 `index.html`을 크롬이나 엣지로 엽니다. 설치도 인터넷도 필요 없습니다.

## 조작
| 키 | 하는 일 |
|---|---|
| W A S D / 방향키 | 이동, 운전 |
| 마우스 | 시점, 왼쪽 클릭은 페인트 총, 오른쪽 클릭은 조준 |
| E | 타기, 내리기, 대화 |
| Shift | 달리기, 터보 |
| Space | 점프, 핸드브레이크 |
| M / R / H | 지도 / 라디오 / 경적 |
| Esc | 멈춤, 설정 |

## 파일
- `js/city.js` 도시와 하늘, `js/models.js` 차와 사람 모양, `js/vehicles.js` 운전과 교통
- `js/people.js` 시민과 주인공, `js/police.js` 추격, `js/missions.js` 미션, `js/audio.js` 소리
- `js/ui.js` 화면 표시, `js/main.js` 시작과 카메라
- `test/autoplay.js` 미션을 자동으로 깨 보는 개발용 시험 (게임에는 쓰이지 않음)

도시, 인물, 이야기, 소리는 모두 이 게임을 위해 새로 만들었습니다. Three.js는 MIT 라이선스입니다.
