"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyProfile, isManager } from "@/lib/data/auth";

type CommentResult = { ok: true } | { ok: false; message: string };

async function myMemberId(): Promise<string | null> {
  const me = await getMyProfile();
  return (me?.member_id as string | null) ?? null;
}

// 운영진 코멘트(총평) 저장 — 경기당 1개 (upsert)
export async function saveMatchComment(matchId: string, body: string) {
  if (!(await isManager())) return;
  const text = body.trim();
  if (!text) return;
  const supabase = await createClient();
  const me = await myMemberId();
  await supabase
    .from("match_comments")
    .upsert({ match_id: matchId, author_id: me, body: text, updated_at: new Date().toISOString() }, { onConflict: "match_id" });
  revalidatePath(`/matches/${matchId}/comment`);
  revalidatePath(`/matches/${matchId}`);
}

export async function deleteMatchComment(matchId: string) {
  if (!(await isManager())) return;
  const supabase = await createClient();
  await supabase.from("match_comments").delete().eq("match_id", matchId);
  revalidatePath(`/matches/${matchId}/comment`);
  revalidatePath(`/matches/${matchId}`);
}

// 회원 댓글/답글 작성
export async function addComment(matchId: string, body: string, parentId: string | null): Promise<CommentResult> {
  const text = body.trim();
  if (!text) return { ok: false, message: "댓글 내용을 입력해주세요." };
  const me = await myMemberId();
  if (!me) return { ok: false, message: "승인된 회원만 댓글을 남길 수 있어요." };
  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({ match_id: matchId, author_id: me, parent_id: parentId, body: text });
  if (error) return { ok: false, message: "댓글을 등록하지 못했어요. 다시 시도해주세요." };
  revalidatePath(`/matches/${matchId}/comment`);
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}

export async function deleteComment(matchId: string, commentId: string): Promise<CommentResult> {
  const supabase = await createClient();
  // RLS: 본인 또는 운영진. 지워진 행이 없으면 권한이 없거나 이미 지워진 것.
  const { data, error } = await supabase.from("comments").delete().eq("id", commentId).select("id");
  if (error || !data?.length) return { ok: false, message: "댓글을 삭제하지 못했어요." };
  revalidatePath(`/matches/${matchId}/comment`);
  return { ok: true };
}

// 좋아요 토글 (target: 'post' | 'comment')
export async function toggleLike(matchId: string, target: "post" | "comment", targetId: string) {
  const me = await myMemberId();
  if (!me) return;
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("comment_likes")
    .select("id")
    .eq("target", target)
    .eq("target_id", targetId)
    .eq("member_id", me)
    .maybeSingle();
  if (existing) {
    await supabase.from("comment_likes").delete().eq("id", existing.id);
  } else {
    await supabase.from("comment_likes").insert({ target, target_id: targetId, member_id: me });
  }
  revalidatePath(`/matches/${matchId}/comment`);
}
