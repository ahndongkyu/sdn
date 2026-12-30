import { createMatch } from "@/lib/actions/matches";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { PlaceSearch } from "@/components/match/place-search";
import { MatchTimeField } from "@/components/match/match-time-field";
import { OpponentField } from "@/components/match/opponent-field";
import { PageHeader } from "@/components/ui/page-header";

const UNIFORMS = ["빨검", "파랑", "연핑크", "진남색"];

export default function NewMatchPage() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());

  return (
    <div>
      <div className="mb-6"><PageHeader back="/matches" close backLabel="경기 등록 취소" title="경기 등록" /></div>

      <form action={createMatch} className="space-y-5">
        <Field label="경기 유형">
          <div className="flex rounded-xl border border-borderblue bg-card p-1 soft-card">
            <label className="flex-1">
              <input type="radio" name="type" value="match" defaultChecked className="peer hidden" />
              <span className="flex min-h-11 items-center justify-center rounded-xl text-body-sm font-bold text-muted transition-colors peer-checked:bg-action peer-checked:text-white">매치</span>
            </label>
            <label className="flex-1">
              <input type="radio" name="type" value="self" className="peer hidden" />
              <span className="flex min-h-11 items-center justify-center rounded-xl text-body-sm font-bold text-muted transition-colors peer-checked:bg-action peer-checked:text-white">자체전</span>
            </label>
          </div>
        </Field>

        <OpponentField />

        <section className="rounded-2xl border border-borderblue bg-card p-4 soft-card">
          <div className="mb-3 flex items-center gap-1.5 text-body font-bold text-fg">
            일정
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-[36px_minmax(0,1fr)] items-center gap-2 max-[360px]:grid-cols-1">
              <label htmlFor="match-date" className="text-caption font-bold text-muted">날짜</label>
              <input id="match-date" name="match_date" type="date" required defaultValue={today} className="input schedule-native-input font-medium tabular-nums" />
            </div>
            <div className="grid grid-cols-[36px_minmax(0,1fr)] items-center gap-2 max-[360px]:grid-cols-1">
              <span className="text-caption font-bold text-muted">시간</span>
              <MatchTimeField />
            </div>
          </div>
        </section>

        <PlaceSearch allowUnspecified variant="section" />

        <Field label="유니폼">
          <select name="uniform" className="input">
            <option value="">선택 안 함</option>
            {UNIFORMS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </Field>

        <Field label="유튜브 영상 URL (선택)">
          <input name="youtube_url" type="url" placeholder="https://youtu.be/..." className="input" />
        </Field>

        <ConfirmSubmit message="이 경기를 등록하시겠습니까?" className="primary-button btn-glow w-full">경기 등록</ConfirmSubmit>
      </form>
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
