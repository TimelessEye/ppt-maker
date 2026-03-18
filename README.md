# SlideGenie — NotebookLM PPT 자동 제작

NotebookLM으로 20~60장짜리 PPT를 자동 생성하는 대화형 웹앱입니다.

## 배포 방법 (5분 소요)

### 1. Gemini API 키 발급 (무료)

1. [Google AI Studio](https://aistudio.google.com/) 접속
2. 왼쪽 메뉴에서 **Get API key** 클릭
3. **Create API key** 클릭
4. 생성된 키 복사해서 메모장에 저장

### 2. GitHub에 업로드

1. [GitHub](https://github.com) 접속 → 로그인
2. 우측 상단 **+** → **New repository** 클릭
3. Repository name: `slidegenie` (또는 원하는 이름)
4. **Create repository** 클릭
5. 이 폴더의 모든 파일을 드래그 앤 드롭으로 업로드
6. **Commit changes** 클릭

### 3. Vercel에서 배포

1. [Vercel](https://vercel.com) 접속 → GitHub 계정으로 로그인
2. **Add New Project** 클릭
3. 방금 만든 `slidegenie` 저장소 선택 → **Import**
4. **Environment Variables** 섹션에서:
   - Name: `GEMINI_API_KEY`
   - Value: 1단계에서 복사한 API 키 붙여넣기
   - **Add** 클릭
5. **Deploy** 클릭
6. 1~2분 후 배포 완료! 표시된 URL로 접속하면 끝

### 완료!

배포된 URL을 누구에게나 공유하면 바로 사용할 수 있습니다.

---

## 로컬에서 테스트 (선택사항)

```bash
# 프로젝트 폴더에서
npm install

# .env.local 파일 생성 후 API 키 입력
echo "GEMINI_API_KEY=여기에_키_입력" > .env.local

# 개발 서버 실행 (로컬 테스트 시 api 폴더 별도 서버 필요)
npm run dev
```

## 기술 스택

- React 18 + Vite
- Gemini 2.5 Flash API (이미지 분석)
- Vercel Serverless Functions (API 키 보호)
