---
description: 가상 서버에서 ConSafe Insight 앱 테스트하기
---

# 가상 서버에서 ConSafe Insight 테스트

이 워크플로우는 ConSafe Insight 애플리케이션을 가상 서버 환경에서 테스트하는 방법을 안내합니다.

## 프로그램 개요

**ConSafe Insight**는 건설현장의 위험요인을 AI로 분석하는 React + TypeScript 웹 애플리케이션입니다.

주요 기능:
- 📸 현장 사진 촬영 또는 업로드
- 🤖 Gemini AI를 통한 위험요인 자동 분석
- 📊 안전 등급(A-E) 평가
- ✅ 체크리스트 관리
- 📋 산업안전보건법 관련 법령 정보

## 테스트 단계

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 확인
`.env.local` 파일에 유효한 Gemini API 키가 설정되어 있는지 확인:
```
GEMINI_API_KEY=your_actual_api_key_here
```

### 3. 개발 서버 실행 (가상 서버 모드)
```bash
npm run dev
```

서버는 다음 설정으로 실행됩니다:
- **포트**: 3000
- **호스트**: 0.0.0.0 (외부 접속 허용)
- **URL**: http://localhost:3000

### 4. 외부 접속 테스트

가상 서버(VPS, AWS EC2 등)에서 실행 시:
- 방화벽에서 3000번 포트를 열어야 합니다
- 브라우저에서 `http://[서버_IP]:3000`으로 접속합니다

### 5. 프로덕션 빌드 테스트

```bash
npm run build
npm run preview
```

## 주요 체크포인트

### ✅ 기능 테스트
1. **홈 화면** 로드 확인
2. **이미지 업로드** 기능 테스트
3. **AI 분석** 기능 테스트 (API 키 필요)
4. **체크리스트** 탭 동작 확인
5. **법령 정보** 탭 확인

### ✅ 네트워크 테스트
1. 로컬 네트워크에서 접속 (`http://[로컬_IP]:3000`)
2. 외부 네트워크에서 접속 (방화벽 설정 필요)

### ✅ 모바일 반응형 테스트
1. 브라우저 개발자 도구에서 모바일 뷰 확인
2. 실제 모바일 기기에서 접속

## 문제 해결

### 의존성 설치 실패
```bash
# 캐시 삭제 후 재시도
npm cache clean --force
npm install
```

### 포트 충돌
`vite.config.ts`에서 포트 변경:
```typescript
server: {
  port: 3001,  // 다른 포트로 변경
  host: '0.0.0.0',
}
```

### API 키 오류
`.env.local` 파일을 확인하고 유효한 Gemini API 키를 설정하세요.

## 기술 스택

- **프레임워크**: React 19.2.4
- **빌드 도구**: Vite 6.2.0
- **언어**: TypeScript 5.8.2
- **AI**: @google/genai (Gemini API)
- **차트**: recharts 3.7.0
- **스타일링**: Tailwind CSS (inline)

## 보안 고려사항

1. `.env.local` 파일은 절대 공개 저장소에 커밋하지 마세요
2. 프로덕션 배포 시 환경 변수를 서버 환경에 설정하세요
3. HTTPS 사용을 권장합니다 (프로덕션 환경)
