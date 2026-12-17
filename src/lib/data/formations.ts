import { createClient } from "@/lib/supabase/server";

export type LineupJson = { preset: string; assignments: { slot: number; memberId: string }[] };
/** 자체전 팀 구성 (layout의 "teams" 키) */
export type TeamsJson = { A: string[]; B: string[] };
/** 키: base · 1~4 · override:1~4 (A팀/정규 매치), 자체전 B팀은 같은 키에 "B:" 접두사, 팀 구성은 "teams" */
export type FormationLayout = Record<string, LineupJson | TeamsJson>;

export async function getFormation(matchId: string): Promise<FormationLayout | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("formations")
    .select("layout")
    .eq("match_id", matchId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error("포메이션을 불러오지 못했어요. 다시 시도해주세요.");
  return (data?.[0]?.layout as FormationLayout) ?? null;
}
