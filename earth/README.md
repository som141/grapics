# 지구 3D 모델

`index.html`, `earth.js`, `elevation-data.js`를 같은 폴더에 두고 Edge나 Chrome에서 `index.html`을 연다. 서버나 라이브러리 설치 없이 실행할 수 있다.

- **회전 시작**을 누르면 지구가 Y축으로 돌아간다. 중심 경도 슬라이더를 움직이면 원하는 방향에서 멈춘다.
- **광원 방향**을 바꾸면 지구의 밝은 부분과 어두운 부분이 이동한다.
- **고도 과장**이 0배이면 단위 구이며, 값을 올리면 육지 정점이 높이에 비례해 바깥으로 나온다. 바다 깊이는 파란색의 밝기로 표현한다.

## 코드 읽는 순서

`makeEarth`에서 위도·경도를 정점으로 바꾸고, `makeTexture`에서 같은 자료로 고도별 색을 만든다. `index.html`의 정점 셰이더가 고도와 회전을 적용하고, 단편 셰이더가 색과 조명을 합친다. `render`가 현재 슬라이더 값을 셰이더에 전달한다.

## 고도 자료

NOAA National Centers for Environmental Information (2022), [ETOPO 2022 Global Relief Model](https://doi.org/10.25921/fd45-gt74). 60초각 Ice Surface 격자에서 위도와 경도 양쪽으로 30칸마다 표본을 읽어 0.5도 간격의 720×360 배열을 만들었다. 각 고도는 m 단위 정수로 반올림했다. 원래 표본은 남위 89.99167도, 동경 0.00833도에서 시작한다. 모델은 이 값을 가장 가까운 0.5도 칸의 대표값으로 사용하므로 작은 섬이나 봉우리가 생략될 수 있다.

[표본 CSV 다운로드](https://oceanwatch.pifsc.noaa.gov/erddap/griddap/ETOPO_2022_v1_60s.csv?z%5B0%3A30%3A10799%5D%5B0%3A30%3A21599%5D). 배열을 다시 만들려면 받은 CSV에 대해 `python prepare-data.py etopo.csv`를 실행한다. 완성된 배열은 저장소에 포함되어 있다.
