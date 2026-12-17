import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, Pencil } from "lucide-react";
import { getMemberById, getMemberKakaoLink } from "@/lib/data/members";
import { getMemberStat } from "@/lib/data/stats";
import { isManager, getMyProfile } from "@/lib/data/auth";
import { POSITION_LABEL, POSITION_BADGE, DETAIL_POSITION_LABEL } from "@/lib/mock";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";

const UNIFORM_COLOR: Record<string, string> = {
  빨검: "#dc2f3c",
  파랑: "#1e4fd6",
  연핑크: "#f6c9d8",
  진남색: "#16234d",
};

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [m, manager, stat, profile] = await Promise.all([getMemberById(id), isManager(), getMemberStat(id), getMyProfile()]);
  if (!m) notFound();
  const kakaoConnected = manager ? await getMemberKakaoLink(id) : false;

  const mine = ((profile?.member_id as string | null) ?? null) === id;
  const badge = POSITION_BADGE[m.position1];

  return (
    <div className="space-y-4">
      <PageHeader back="/members" title="회원정보" right={(manager || mine) && (
        <Link href={`/members/${id}/edit`} className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-body-sm font-bold text-muted">
          <Pencil size={14} aria-hidden /> {mine && !manager ? "내 정보 수정" : "편집"}
        </Link>
      )} />

      <section className="profile-card rounded-2xl px-4 py-5 text-center text-white">
        <div className="mx-auto mb-2.5 flex justify-center">
          <Avatar size={64} onDark />
        </div>
        <div className="text-title-2 font-bold">{m.name}</div>
        {m.nickname && <div className="text-caption text-navy-muted">@{m.nickname}</div>}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
          {m.role === "manager" && <span className="inline-flex h-[22px] items-center rounded-full bg-accent px-2 text-badge font-bold">운영진{m.title ? ` · ${m.title}` : ""}</span>}
          <span className="inline-flex h-[22px] items-center rounded-full px-2 text-badge font-bold" style={{ background: badge.bg, color: badge.fg }}>
            {m.position1} {POSITION_LABEL[m.position1]}
          </span>
          {m.position2 && (
            <span className="inline-flex h-[22px] items-center rounded-full bg-white/10 px-2 text-badge text-navy-muted">
              {m.position2}{DETAIL_POSITION_LABEL[m.position2] ? ` · ${DETAIL_POSITION_LABEL[m.position2]}` : ""}
            </span>
          )}
        </div>
      </section>

      {manager && (
        <section>
          <h2 className="mb-3 text-title-3 font-bold text-fg">계정 연동</h2>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-card soft-card px-4 py-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${kakaoConnected ? "bg-tint text-accent" : "bg-sunken text-subtle"}`}>
              <MessageCircle size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-body font-bold text-fg">카카오 계정 {kakaoConnected ? "연결됨" : "미연결"}</div>
              <div className="text-caption text-muted">
                {kakaoConnected ? "카카오 로그인 계정과 연결되어 있어요." : "연결된 카카오 로그인 계정이 없어요."}
              </div>
            </div>
            
          </div>
        </section>
      )}

      <div>
        <h2 className="mb-3 text-title-3 font-bold text-fg">유니폼별 등번호</h2>
        {m.member_numbers.length ? (
          <div className="grid grid-cols-2 gap-3">
            {m.member_numbers.map((n) => (
              <div key={n.uniform} className="flex items-center gap-3 rounded-2xl border border-line bg-card soft-card px-4 py-3">
                <div className="flex size-10 items-center justify-center rounded-lg border-2 border-ink text-body font-bold text-white" style={{ background: UNIFORM_COLOR[n.uniform] ?? "#888" }}>
                  {n.number}
                </div>
                <div>
                  <div className="text-body font-bold text-fg">{n.uniform}</div>
                  <div className="text-caption text-muted">{n.number}번</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-card soft-card px-4 py-6 text-center text-body-sm text-muted">등록된 등번호가 없어요.</div>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-title-3 font-bold text-fg">{new Date().getFullYear()} 시즌 기록</h2>
        <div className="grid grid-cols-5 rounded-2xl border border-line bg-card px-2 py-4 soft-card">
          <Stat v={stat?.games ?? 0} l="출전" />
          <Stat v={stat?.goals ?? 0} l="득점" />
          <Stat v={stat?.assists ?? 0} l="도움" />
          <Stat v={stat?.attackPoints ?? 0} l="공격P" />
          <Stat v={`${stat?.attendRate ?? 0}%`} l="출석률" />
        </div>
      </div>
    </div>
  );
}

function Stat({ v, l }: { v: string | number; l: string }) {
  return (
    <div className="min-w-0 text-center">
      <div className="text-title-2 font-extrabold tabular-nums text-fg">{v}</div>
      <div className="text-caption text-muted">{l}</div>
    </div>
  );
}
