"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyProfile } from "@/lib/data/auth";

type CommentResult = { ok: true } | { ok: false; message: string };

export async function addAttendComment(matchId: string, body: string): Promise<CommentResult> {
  const text = body.trim();
  if (!text) return { ok: false, message: "댓글 내용을 입력해주세요." };
  const me = await getMyProfile();
  const memberId = (me?.member_id as string | null) ?? null;
  if (!memberId) return { ok: false, message: "승인된 회원만 댓글을 남길 수 있어요." };
  const supabase = await createClient();
  const { error } = await supabase.from("attend_comments").insert({ match_id: matchId, author_id: memberId, body: text });
  if (error) return { ok: false, message: "댓글을 등록하지 못했어요. 다시 시도해주세요." };
  revalidatePath(`/matches/${matchId}/attend`);
  return { ok: true };
}

export async function deleteAttendComment(matchId: string, commentId: string): Promise<CommentResult> {
  const supabase = await createClient();
  // RLS: 본인 또는 운영진. 지워진 행이 없으면 권한이 없거나 이미 지워진 것.
  const { data, error } = await supabase.from("attend_comments").delete().eq("id", commentId).select("id");
  if (error || !data?.length) return { ok: false, message: "댓글을 삭제하지 못했어요." };
  revalidatePath(`/matches/${matchId}/attend`);
  return { ok: true };
}
