// 포지션 색은 이 파일 한 곳에서만 정의한다.
// (라인업 공유 이미지는 캔버스라 CSS 변수를 못 써서 TS가 원본이다.)
export type PositionArea = "GK" | "DF" | "MF" | "FW";

/** 진한 색: 아바타 원·점·막대 */
export const POSITION_COLOR: Record<PositionArea, string> = {
  GK: "#dba11c", // 금색 (자체전 B팀 주황과 구분)
  DF: "#3a7bd5",
  MF: "#5b9124",
  FW: "#e8568a",
};

/** 연한 칩: 배경 + 글자 (명암 4.5 이상) */
export const POSITION_BADGE: Record<PositionArea, { bg: string; fg: string }> = {
  GK: { bg: "#fdf5dc", fg: "#7a5a00" },
  DF: { bg: "#e7f0fb", fg: "#1f5596" },
  MF: { bg: "#ebf4e1", fg: "#3f6b16" },
  FW: { bg: "#fce6ee", fg: "#b23368" },
};

/** 라인업 구장 칩 (편집 화면과 공유 이미지 공통) */
export const LINEUP_POSITION_COLORS: Record<PositionArea, { background: string; foreground: string; border: string }> = {
  GK: { background: "#f8e3a8", foreground: "#6b4f00", border: "#c9a24a" },
  DF: { background: "#c4dcf5", foreground: "#244f7e", border: "#7c9fc3" },
  MF: { background: "#d3e7bf", foreground: "#3a5f16", border: "#93b46e" },
  FW: { background: "#f2ccd9", foreground: "#79354f", border: "#bf8b9d" },
};
