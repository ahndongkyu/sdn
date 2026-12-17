import { LINEUP_POSITION_COLORS } from "./position-colors";

// 편집 화면과 공유 이미지에 같은 포지션 색상을 사용한다. (정의는 position-colors.ts)
export { LINEUP_POSITION_COLORS };

// 구장 자리(LB, CDM 등)가 속한 포지션 구역
export function slotArea(label: string): keyof typeof LINEUP_POSITION_COLORS {
  if (label === "GK") return "GK";
  if (["LB", "RB", "CB", "LWB", "RWB"].includes(label)) return "DF";
  if (["LW", "RW", "ST", "CF"].includes(label)) return "FW";
  return "MF";
}

export function lineupPositionColor(label: string) {
  return LINEUP_POSITION_COLORS[slotArea(label)];
}

// 출전 쿼터 수 배지 색 (권장 범위 기준)
export function quarterCountColor(count: number, target: { low: number; high: number }) {
  if (count >= target.high) return "#16b585"; // 충분
  if (count >= target.low) return "#2f9e8b"; // 권장 하한
  if (count === 0) return "#8f99aa"; // 미출전
  if (count >= target.low - 1) return "#d97f1c"; // 조금 부족
  return "#dc2f3c"; // 많이 부족
}
