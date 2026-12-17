# PetFinder.my – AI Fur Good 리서치 및 전략 문서

작성일: 2026-12-17  
대상 대회: **PetFinder.my – AI Fur Good (Kaggle Hackathon)**

---

## 1. 대회 개요 및 일정

- **시작일**: 2026-12-15
- **최종 제출 마감**: 2027-02-28 23:59 UTC (= **2027-03-01 08:59 KST**)
- **수상 발표**: 2027-04-30
- **라이브 유지 의무**: 최소 수상 발표일(~2027-04-30)까지 공개 라이브 URL 유지
- **상금 구조** (메인 + 카테고리 중복 수상 가능):
  - 메인 1위 `$20,000` / 2위 `$10,000` / 3위 `$5,000`
  - **Budget Deployment Award (`$5,000`)**: *"near-zero inference/hosting cost (classical ML, browser ONNX/WebGPU, static hosting)이면서 전체 품질 높은 시스템"* → **핵심 타겟 카테고리**
  - Community Engagement Award (`$5,000`)
  - Premium Feature Award (`$5,000`)

---

## 2. 심사 루브릭 (100점) 및 공략 포인트

| 항목 | 배점 | 핵심 평가 기준 | PawBoost 공략 전략 |
|---|---:|---|---|
| **Data Science & Modeling** | **30%** | ML이 제품의 실제 문제를 해결하는가, Kaggle Notebook에 건전한 CV·베이스라인·정직한 오류분석이 있는가 | Pawpularity(회귀+12플래그) + Adoption Speed(서열 분류) + 모금 전환 예측(캘리브레이션) 3축 모델링. 단순 베이스라인(평균/Ridge) → LightGBM / 경량 CNN 비교표와 K-Fold CV, 오차 구간·실패 사례 정직 공개 |
| **Impact & Viability** | **30%** | 실제 모금 경로(누가 왜 내는가), 봇/어뷰징 방지책 | 구조자/보호소의 "한 끼 후원(RM5/10/20)" 소액 공유 카드 모델. 친구·SNS 지인 타겟. Turnstile 권고 + 클라이언트 rate-limit/휴리스틱 봇 필터 시뮬레이션 |
| **Functionality & UX** | **20%** | 새 입력에서도 안정 동작, 노트북 모델과 사이트의 실제 연결, 엣지케이스 처리 | 브라우저 내 224×224 리사이즈 → ONNX Runtime Web(WASM) 추론. 극단적 종횡비, 손상/비반려동물 이미지, 빈 텍스트, 오프라인/모델 미로드 시 명확한 폴백 처리 |
| **Operating Cost & Margin** | **10%** | 1,000 active users당 호스팅·추론 비용 vs 기대 모금액 | Cloudflare Pages 정적 호스팅(`$0`) + 클라이언트 WASM 추론(`$0`) → **1,000명당 비용 < $0.10**, 순마진 > 99% |
| **Writeup & Demo Video** | **10%** | ≤1,500단어 Writeup + ≤3분 YouTube 데모 | 핵심 수치·아키텍처·오류분석·비용표를 1,500단어 이내 영문으로 압축, 3분 내 실제 업로드→코칭→후원 시연 |

---

## 3. 데이터셋 및 선행 Kaggle 대회 조사

### 3.1 활용 가능 스타터 데이터
1. **PetFinder.my Adoption Prediction** (`14,993` pet profiles)
   - 테이블 피처: `Type`(개/고양이), `Age`, `Breed1/2`, `Gender`, `Color1/2/3`, `MaturitySize`, `FurLength`, `Vaccinated`, `Dewormed`, `Sterilized`, `Health`, `Quantity`, `Fee`, `State`, `RescuerID`
   - 텍스트/메타: `Description` + Google Cloud Natural Language 감성 점수(`sentiment`), 사진 메타데이터(`PhotoAmt`, Vision API 메타)
   - 타겟: `AdoptionSpeed` (`0`: 당일, `1`: 1~7일, `2`: 8~30일, `3`: 31~90일, `4`: 100일 이상 미입양)
2. **PetFinder.my Pawpularity Contest** (`9,912` photo records)
   - 입력: 반려동물 사진 + 12개 이진 구도 플래그 (`Subject Focus`, `Eyes`, `Face`, `Near`, `Action`, `Accessory`, `Group`, `Collage`, `Human`, `Occlusion`, `Info`, `Blur`)
   - 타겟: `Pawpularity` (0~100 정규화 인기도 점수)
3. **외부 데이터 / 합성 데이터**
   - 공개 UI 데모 이미지: **Oxford-IIIT Pets** 등 CC/공개 라이선스 이미지 또는 스타터 데이터(스태프 허용 확인).
   - 모금/봇 로그: 실제 거래 데이터가 없으므로 **문서화된 합성 거래·상호작용 로그** 생성 및 시뮬레이션 명시.
   - **금지**: `petfinder.my` 라이브 사이트·앱 스크래핑/복사(실격), 원본 대회 데이터셋 GitHub 재배포.

### 3.2 선행 대회 상위 솔루션 핵심 인사이트

#### A. Adoption Prediction (QWK 평가)
- **LightGBM / CatBoost 중심 GBDT**: 테이블 피처 + 텍스트 TF-IDF/감성 + 이미지 임베딩/통계 결합이 가장 안정적.
- **피처 엔지니어링**: 품종/지역 빈도 인코딩, `Fee == 0`(무료 입양) 여부, 설명 길이/단어 수/감성 점수, `RescuerID` 기반 집계(단, 실서비스 추론 시 신규 구조자 콜드스타트 처리를 위해 **단일 프로필 전용 피처셋**과 분리 필수!).
- **서열 회귀 + Threshold 최적화(`OptimizedRounder`)**: 5클래스 분류보다 연속형 회귀(MSE/RMSE) 후 Nelder-Mead 등으로 클래스 경계값을 최적화하는 방식이 QWK 및 서열 MAE에서 우수.

#### B. Pawpularity Contest (RMSE 평가)
- **2단계 파이프라인(백본 임베딩 + Ridge/SVR/GBDT)**:
  - Vision Transformer(Swin-Large 등) 또는 경량 CNN에서 추출한 임베딩 + 12개 메타 플래그를 **Ridge Regression / SVR**에 입력하는 2단계 구조가 ~9,900장 규모의 노이즈 많은 라벨에서 과적합을 크게 줄임.
  - 타겟 클리핑(예: 85 이상 극단값 완화) 및 K-Fold Stratified CV(타겟 구간별 층화 추출)가 표준.
- **PawBoost 적용 시사점**:
  - 브라우저는 Swin-Large(수백 MB)를 돌릴 수 없으므로, **MobileNetV3-Small / EfficientNet-Lite0 (INT8/FP16 ONNX, ~3–6MB)** 로 이미지 임베딩을 뽑고, **Ridge/LightGBM 헤드(<1MB)** 로 Pawpularity 및 12개 구도 플래그를 추론한다.
  - 이렇게 하면 선행 대회 우승 전략(2단계 임베딩+선형/GBDT 헤드)을 계승하면서도 **총 모델 크기 < 10MB** 로 Budget Deployment Award 조건을 완벽히 충족한다.

---

## 4. 제품 아키텍처 & 차별화 전략

### 4.1 제품명 제안
- **PawBoost** (기존안 유지 — 직관적이고 짧음) 또는 부제: *"Zero-Server Pet Photo Coach & Micro-Fundraising Studio"*

### 4.2 차별화 포인트
1. **단순 점수 예측기가 아닌 "행동 가능한 사진 코치(Actionable Photo Coach)"**:
   - Pawpularity 숫자만 주지 않고, 12개 구도 플래그 확률을 예측해 *"눈이 가려져 있음(Occlusion ↑ / Eyes ↓) → 눈이 보이는 정면 사진으로 교체 시 예상 +9점"* 처럼 **Counterfactual 개선 가이드** 제공.
2. **입양 속도 + 모금 전략 연동**:
   - `AdoptionSpeed`가 느릴 것으로 예측되는(예: 노령견, 장애, Fee 있음, 믹스견) 동물일수록 보호소 유지비가 오래 들므로, **"장기 보호 집중 후원(Long-Stay Care Goal)"** 배지와 목표 금액을 자동 제안 → **보호소 실제 pain point와 모금 논리(Impact & Viability 30%) 직결**.
3. **URL-Hash 기반 서버리스 공유 카드**:
   - DB 없이 `#/card/<url-safe-base64>`에 카드 상태(이름, 종, 나이, 이야기, ML 점수, 목표액)를 인코딩.
   - 이미지 자체는 URL에 넣지 않거나(용량 초과 방지) 초경량 썸네일/아바타만 선택적으로 포함하고, 업로드 시 로컬 `sessionStorage`/선택적 해시 압축으로 즉시 미리보기 제공.

---

## 5. 리스크 및 대응 방안

| 리스크 | 영향 | 대응 방안 |
|---|---|---|
| **로컬 PC 사양 제약 (N100, GPU 없음)** | 로컬에서 CNN/LightGBM 대용량 학습 불가 | 모든 학습·튜닝·ONNX 변환은 **Kaggle 무료 GPU/CPU Notebook**에서만 수행. 로컬은 웹앱·문서·경량 스크립트만 담당 |
| **브라우저 모델 용량 초과 (>15MB)** | 모바일 초기 로딩 지연, Budget Award 감점 | 백본 `MobileNetV3-Small`(INT8 양자화 ~2.5MB) + LightGBM/Ridge ONNX(<1MB)로 총 **<10MB** 유지. 모델 미로드 시 명시적 폴백 제공 |
| **URL 해시 길이 제한** | 사진 base64를 URL에 넣으면 메신저에서 잘림 | URL payload에는 텍스트·점수·색상테마·샘플ID만(~500B). 사용자 업로드 사진은 클라이언트 캔버스 128px JPEG(저용량) 옵션 또는 로컬 세션 캐시로 분리 |
| **규정 위반 (스크래핑/원본데이터 커밋/결제)** | 실격 리스크 | 스타터 데이터/CC 이미지만 사용, `data/raw`는 `.gitignore` 처리, 결제 UI에 **SIMULATION** 배지 상시 노출 |
| **모금 예측의 과장** | Data Science 심사 감점 | 합성 로그 기반 캘리브레이션임을 명시하고 예측 구간(예: `RM 45 – RM 90`, 신뢰구간)을 정직하게 표기 |

---

## 6. 다음 단계 로드맵
1. **Week 1 (현재)**: 리서치/아키텍처/비용 문서화 + 웹앱 1차 프로토타입 + Kaggle Notebook 골격 완성.
2. **Week 2**: Kaggle Notebook에서 Adoption Prediction & Pawpularity 실제 데이터 EDA + 베이스라인 + LightGBM/MobileNetV3 ONNX 학습 및 Export.
3. **Week 3**: Export된 `.onnx` 모델(`web/models/`)을 웹앱 `onnx_loader.js`에 실제 연결 및 엣지케이스/모바일 테스트.
4. **Week 4**: Cloudflare Pages 배포, 합성 후원/봇 로그 실험 및 오류분석 보강, ≤1,500단어 Writeup + ≤3분 YouTube 데모 영상 제작.
