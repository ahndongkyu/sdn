"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart, MessageCircle, Send, Pencil, Trash2, X } from "lucide-react";
import { POSITION_COLOR, type Position } from "@/lib/mock";
import { saveMatchComment, deleteMatchComment, addComment, deleteComment, toggleLike } from "@/lib/actions/comments";
import type { MatchTalk, TalkComment } from "@/lib/data/comments";
import { formatDateKo } from "@/lib/format";
import { toast } from "@/lib/toast";

// 한글 입력 중(조합 중) Enter는 글자 확정용이라 전송하지 않는다.
const isSubmitKey = (e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && !e.nativeEvent.isComposing;

export function TalkView({
  matchId,
  talk,
  isManager,
  canComment,
  myMemberId,
}: {
  matchId: string;
  talk: MatchTalk;
  isManager: boolean;
  canComment: boolean;
  myMemberId: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [postText, setPostText] = useState(talk.post?.body ?? "");
  const [newC, setNewC] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [, start] = useTransition();
  const router = useRouter();

  const savePost = () => {
    if (!postText.trim()) return;
    start(async () => { await saveMatchComment(matchId, postText); setEditing(false); router.refresh(); });
  };
  const removePost = () => {
    if (!window.confirm("코멘트를 삭제할까요?")) return;
    start(async () => { await deleteMatchComment(matchId); setPostText(""); router.refresh(); });
  };
  const submitComment = (parentId: string | null, text: string, clear: () => void) => {
    if (!text.trim()) return;
    start(async () => {
      const result = await addComment(matchId, text, parentId);
      if (!result.ok) { toast(result.message); return; }
      clear(); setReplyTo(null); router.refresh();
    });
  };
  const removeComment = (id: string) => {
    if (!window.confirm("댓글을 삭제할까요?")) return;
    start(async () => {
      const result = await deleteComment(matchId, id);
      if (!result.ok) toast(result.message);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {/* 운영진 코멘트 (게시글) */}
      {talk.post && !editing ? (
        <section className="rounded-2xl border border-line bg-card soft-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="brand-logo flex h-9 w-9 items-center justify-center rounded-xl text-[9px] font-bold">SDN</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-body-sm font-bold">
                운영진 <span className="inline-flex h-[18px] shrink-0 items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">공식</span>
              </div>
              <div className="break-keep text-caption text-subtle">{formatDateKo(talk.post.createdAt.slice(0, 10)).short} · 경기 총평</div>
            </div>
            {isManager && (
              <div className="flex gap-2">
                <button aria-label="코멘트 수정" onClick={() => { setPostText(talk.post!.body); setEditing(true); }} className="icon-button border border-line text-muted"><Pencil size={18} aria-hidden /></button>
                <button aria-label="코멘트 삭제" onClick={removePost} className="icon-button border border-line text-danger"><Trash2 size={18} aria-hidden /></button>
              </div>
            )}
          </div>
          <div className="break-keep whitespace-pre-line text-body leading-relaxed text-fg [overflow-wrap:anywhere]">{talk.post.body}</div>
          <div className="mt-3 flex items-center gap-2 border-t border-divider pt-1">
            <LikeBtn matchId={matchId} target="post" targetId={talk.post.id} likes={talk.post.likes} liked={talk.post.likedByMe} disabled={!canComment} />
            <span className="flex items-center gap-1.5 text-body-sm font-bold text-muted"><MessageCircle size={15} /> {talk.commentCount}</span>
          </div>
        </section>
      ) : isManager ? (
        <section className="rounded-2xl border border-line bg-card soft-card p-4">
          <div className="mb-2 text-body-sm font-bold">경기 코멘트 <span className="text-badge font-normal text-subtle">(운영진 총평)</span></div>
          <textarea
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            maxLength={300}
            placeholder="오늘 경기 총평을 남겨보세요."
            className="min-h-[92px] w-full resize-none rounded-xl border border-line bg-sunken p-3 text-title-3 leading-relaxed"
          />
          <div className="mt-2 flex justify-end gap-2">
            {editing && <button onClick={() => setEditing(false)} className="min-h-11 rounded-xl border border-line px-4 text-body-sm font-bold text-muted">취소</button>}
            <button onClick={savePost} className="primary-button">저장</button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-divider bg-card soft-card px-4 py-8 text-center text-body-sm text-subtle">
          아직 운영진 코멘트가 없어요.
        </section>
      )}

      {/* 댓글 */}
      <div>
        <div className="mb-3 text-title-3 font-bold text-fg">댓글 {talk.commentCount}</div>

        {canComment && (
          <div className="mb-4 flex items-center gap-2">
            <input
              value={newC}
              onChange={(e) => setNewC(e.target.value)}
              onKeyDown={(e) => { if (isSubmitKey(e)) submitComment(null, newC, () => setNewC("")); }}
              aria-label="댓글"
              placeholder="댓글 달기…"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-sunken px-4 text-title-3"
            />
            <button aria-label="댓글 전송" onClick={() => submitComment(null, newC, () => setNewC(""))} className="icon-button rounded-full bg-action text-white"><Send size={18} aria-hidden /></button>
          </div>
        )}

        {talk.comments.length === 0 ? (
          <div className="py-6 text-center text-caption text-faint">첫 댓글을 남겨보세요.</div>
        ) : (
          <div className="space-y-4">
            {talk.comments.map((c) => (
              <div key={c.id}>
                <CommentItem c={c} matchId={matchId} canComment={canComment} onReply={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyText(""); }} onDelete={c.authorId === myMemberId ? () => removeComment(c.id) : undefined} />
                {c.replies.map((r) => (
                  <div key={r.id} className="ml-9 mt-3">
                    <CommentItem c={r} matchId={matchId} canComment={canComment} reply onDelete={r.authorId === myMemberId ? () => removeComment(r.id) : undefined} />
                  </div>
                ))}
                {replyTo === c.id && canComment && (
                  <div className="ml-9 mt-3 flex items-center gap-2">
                    <input
                      autoFocus
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => { if (isSubmitKey(e)) submitComment(c.id, replyText, () => setReplyText("")); }}
                      aria-label="답글"
                      placeholder={`${c.authorName}에게 답글…`}
                      className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-sunken px-3 text-title-3"
                    />
                    <button aria-label="답글 닫기" onClick={() => setReplyTo(null)} className="icon-button text-muted"><X size={18} aria-hidden /></button>
                    <button aria-label="답글 전송" onClick={() => submitComment(c.id, replyText, () => setReplyText(""))} className="icon-button rounded-full bg-action text-white"><Send size={18} aria-hidden /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CommentItem({
  c, matchId, canComment, reply, onReply, onDelete,
}: {
  c: TalkComment; matchId: string; canComment: boolean; reply?: boolean; onReply?: () => void; onDelete?: () => void;
}) {
  const color = POSITION_COLOR[c.position1 as Position] ?? "#889";
  const size = reply ? "h-6.5 w-6.5 text-[9px]" : "h-[30px] w-[30px] text-badge";
  return (
    <div className="flex gap-3">
      <span className={`flex ${size} shrink-0 items-center justify-center rounded-full font-bold text-white`} style={{ background: color, height: reply ? 26 : 30, width: reply ? 26 : 30 }}>
        {c.authorName.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1 text-body-sm font-bold [overflow-wrap:anywhere]">
          {c.authorName}
          {c.isManagerAuthor && <span className="inline-flex h-[18px] shrink-0 items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">{c.title ?? "운영진"}</span>}
        </div>
        <div className="mt-0.5 break-keep whitespace-pre-line text-body leading-relaxed text-fg [overflow-wrap:anywhere]">{c.body}</div>
        <div className="flex flex-wrap items-center gap-x-2 text-caption text-muted">
          <span>{timeago(c.createdAt)}</span>
          <LikeBtn matchId={matchId} target="comment" targetId={c.id} likes={c.likes} liked={c.likedByMe} disabled={!canComment} small />
          {!reply && canComment && <button onClick={onReply} className="min-h-11 min-w-11 text-body-sm font-bold text-accent-strong">답글</button>}
          {onDelete && <button onClick={onDelete} className="ml-auto min-h-11 min-w-11 text-body-sm font-bold text-lose-tx">삭제</button>}
        </div>
      </div>
    </div>
  );
}

function LikeBtn({
  matchId, target, targetId, likes, liked, disabled, small,
}: {
  matchId: string; target: "post" | "comment"; targetId: string; likes: number; liked: boolean; disabled?: boolean; small?: boolean;
}) {
  const [on, setOn] = useState(liked);
  const [count, setCount] = useState(likes);
  const [, start] = useTransition();
  return (
    <button
      disabled={disabled}
      onClick={() => { const n = !on; setOn(n); setCount((c) => c + (n ? 1 : -1)); start(() => toggleLike(matchId, target, targetId)); }}
      aria-label={`좋아요 ${count}개`}
      aria-pressed={on}
      className={`flex min-h-11 min-w-11 items-center justify-center gap-1 text-body-sm font-bold disabled:opacity-50 ${on ? "text-lose-tx" : "text-muted"}`}
    >
      <Heart size={small ? 14 : 16} aria-hidden fill={on ? "currentColor" : "none"} /> {count}
    </button>
  );
}

function timeago(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return formatDateKo(iso.slice(0, 10)).short;
}
