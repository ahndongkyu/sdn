// 포지션 색은 이 파일 한 곳에서만 정의한다.
// (라인업 공유 이미지는 캔버스라 CSS 변수를 못 써서 TS가 원본이다.)
export type PositionArea = "GK" | "DF" | "MF" | "FW";

/** 진한 색: 아바타 원·점·막대 */
export const POSITION_COLOR: Record<PositionArea, string> = {
  GK: "#c9962a", // 황토
  DF: "#5b8db8", // 회청 (버튼 파랑과 구분)
  MF: "#7f8f2e", // 올리브 (승리·참석 초록과 구분)
  FW: "#d9668f", // 로즈 (패배 빨강·B팀 검빨과 구분)
};

/** 연한 칩: 배경 + 글자 (명암 4.5 이상) */
export const POSITION_BADGE: Record<PositionArea, { bg: string; fg: string }> = {
  GK: { bg: "#f7f0dc", fg: "#735400" },
  DF: { bg: "#e6eef5", fg: "#2c5878" },
  MF: { bg: "#eff1dc", fg: "#55621a" },
  FW: { bg: "#fbe8ef", fg: "#a63a64" },
};

/** 라인업 구장 칩 (편집 화면과 공유 이미지 공통) */
export const LINEUP_POSITION_COLORS: Record<PositionArea, { background: string; foreground: string; border: string }> = {
  GK: { background: "#f1e2b8", foreground: "#654a00", border: "#c4a25a" },
  DF: { background: "#cfdeec", foreground: "#2a4f6e", border: "#86a5c2" },
  MF: { background: "#dfe4bf", foreground: "#4a5518", border: "#a3ad6a" },
  FW: { background: "#f3d0dd", foreground: "#7a3651", border: "#c08ea2" },
};
