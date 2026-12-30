import { notFound } from "next/navigation";
import { getMatch } from "@/lib/data/matches";
import { updateMatch, deleteMatch } from "@/lib/actions/matches";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { PlaceSearch } from "@/components/match/place-search";
import { CancelMatchButton } from "@/components/match/cancel-match-button";
import { MatchTimeField } from "@/components/match/match-time-field";
import { OpponentField } from "@/components/match/opponent-field";
import { PageHeader } from "@/components/ui/page-header";

const UNIFORMS = ["빨검", "파랑", "연핑크", "진남색"];

export default async function EditMatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const match = await getMatch(id);
  if (!match) notFound();
  const canCancel = match.score_for === null && match.status !== "cancelled";

  return (
    <div>
      <div className="mb-6"><PageHeader back={`/matches/${id}`} close backLabel="경기 수정 취소" title="경기 수정" /></div>

      {error === "has_records" && (
        <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-3 py-3 text-caption leading-relaxed text-danger">
          참석·결과·댓글 등 기록이 있는 경기는 삭제할 수 없어요. 경기 취소를 사용하면 기록은 보존되고 집계에서만 제외됩니다.
        </p>
      )}
      {error === "save" && (
        <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-3 py-3 text-caption leading-relaxed text-danger">
          경기 정보를 저장하지 못했어요. 다시 시도해주세요.
        </p>
      )}

      <form id="match-edit-form" action={updateMatch} className="space-y-5">
        <input type="hidden" name="id" value={id} />

        <Field label="경기 유형">
          <div className="flex rounded-xl border border-borderblue bg-card p-1 soft-card">
            <label className="flex-1">
              <input type="radio" name="type" value="match" defaultChecked={match.type === "match"} className="peer hidden" />
              <span className="flex min-h-11 items-center justify-center rounded-xl text-body-sm font-bold text-muted transition-colors peer-checked:bg-action peer-checked:text-white">매치</span>
            </label>
            <label className="flex-1">
              <input type="radio" name="type" value="self" defaultChecked={match.type === "self"} className="peer hidden" />
              <span className="flex min-h-11 items-center justify-center rounded-xl text-body-sm font-bold text-muted transition-colors peer-checked:bg-action peer-checked:text-white">자체전</span>
            </label>
          </div>
        </Field>

        <OpponentField defaultOpponent={match.opponent} />

        <section className="rounded-2xl border border-borderblue bg-card p-4 soft-card">
          <div className="mb-3 text-body font-bold text-fg">일정</div>
          <div className="space-y-3">
            <div className="grid grid-cols-[36px_minmax(0,1fr)] items-center gap-2 max-[360px]:grid-cols-1">
              <label htmlFor="match-date" className="text-caption font-bold text-muted">날짜</label>
              <input id="match-date" name="match_date" type="date" required defaultValue={match.match_date} className="input schedule-native-input font-medium tabular-nums" />
            </div>
            <div className="grid grid-cols-[36px_minmax(0,1fr)] items-center gap-2 max-[360px]:grid-cols-1">
              <span className="text-caption font-bold text-muted">시간</span>
              <MatchTimeField defaultTime={match.match_time} />
            </div>
          </div>
        </section>

        <PlaceSearch defaultPlace={match.place ?? ""} defaultAddress={match.place_address ?? ""} defaultLat={match.place_lat} defaultLng={match.place_lng} allowUnspecified variant="section" />

        <Field label="유니폼">
          <select name="uniform" defaultValue={match.uniform ?? ""} className="input">
            <option value="">선택 안 함</option>
            {UNIFORMS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </Field>

        <Field label="유튜브 영상 URL (선택)">
          <input name="youtube_url" type="url" defaultValue={match.youtube_url ?? ""} placeholder="https://youtu.be/..." className="input" />
        </Field>

        <label className="flex items-center gap-3 rounded-xl border border-divider bg-card px-4 py-3 text-body-sm text-muted soft-card">
          <input name="notify_attendees" type="checkbox" className="h-4 w-4 accent-[var(--sdn-accent)]" />
          <span>
            <strong className="font-bold text-fg">참석자에게 변경 알림 보내기</strong>
            <span className="mt-0.5 block text-badge text-subtle">날짜·시간·장소·상대팀이 바뀐 경우에만 발송됩니다.</span>
          </span>
        </label>
      </form>

      <div className="mt-6 grid grid-cols-2 gap-2 border-t border-divider pt-4">
        <ConfirmSubmit form="match-edit-form" message="수정 사항을 저장하시겠습니까?" className="primary-button col-span-full">
          수정 저장
        </ConfirmSubmit>
        {canCancel && <CancelMatchButton matchId={id} />}
        <form action={deleteMatch} className={canCancel ? undefined : "col-span-full"}>
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit message="이 경기를 삭제하시겠습니까? 되돌릴 수 없어요." className="flex min-h-11 w-full items-center justify-center rounded-xl border border-danger/40 text-body-sm font-bold text-lose-tx">
            경기 삭제
          </ConfirmSubmit>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 text-caption font-bold text-muted">{label}</div>
      {children}
    </div>
  );
}
