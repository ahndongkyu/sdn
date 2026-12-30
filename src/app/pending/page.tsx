import { redirect } from "next/navigation";
import { Check, UserPlus, X } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { getMyProfile } from "@/lib/data/auth";
import { SignupForm } from "@/components/auth/signup-form";

export default async function PendingPage() {
  const profile = await getMyProfile();
  if (!profile) redirect("/login");
  if (profile.member_id) redirect("/"); // 이미 승인됨

  const p = profile as {
    claimed_name?: string | null;
    claimed_position1?: string | null;
    claimed_position2?: string | null;
    claimed_num_red?: number | null;
    claimed_num_blue?: number | null;
    signup_rejected_at?: string | null;
  };
  const claimed = p.claimed_name ?? "";
  const rejected = !!p.signup_rejected_at;

  return (
    <div className="app-shell flex items-center justify-center p-4">
      <div className="hero-card w-full rounded-2xl px-5 py-8 max-[360px]:px-4 max-[360px]:py-5">
        <div className="relative mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-white/10 max-[360px]:mb-2 max-[360px]:size-10"><UserPlus size={24} aria-hidden /></div>
        <h1 className="relative mb-1 text-center text-title-2 font-bold text-white">가입 신청</h1>
        <p className="relative mb-4 text-center text-body-sm leading-relaxed text-onpanelmuted">
          정보를 입력하면 운영진이 확인 후 승인해요
        </p>

        {claimed && (
          <div className="relative mb-4 flex items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-body-sm text-onpanelmuted">
            {rejected ? <X size={16} className="shrink-0 text-white" aria-hidden /> : <Check size={16} className="shrink-0 text-white" aria-hidden />}
            <span className="break-keep [overflow-wrap:anywhere]">
              <b className="text-white">{claimed}</b> 님 신청이 {rejected ? "거절됐어요 · 정보를 수정해 다시 신청할 수 있어요" : "승인 대기 중"}
            </span>
          </div>
        )}

        <SignupForm
          defaultName={claimed}
          defaultPos1={p.claimed_position1 ?? ""}
          defaultPos2={p.claimed_position2 ?? ""}
          defaultNumRed={p.claimed_num_red != null ? String(p.claimed_num_red) : ""}
          defaultNumBlue={p.claimed_num_blue != null ? String(p.claimed_num_blue) : ""}
          submitted={!!claimed && !rejected}
        />

        <div className="relative mt-3 break-keep text-center text-body-sm leading-relaxed text-onpanelmuted">
          이름이 기존 명단과 같으면 기존 기록에 연결하고, 명단에 없으면 새 회원으로 등록해요.
        </div>

        <form action={signOut} className="relative mt-3 text-center">
          <button className="min-h-11 rounded-xl border border-panel-soft px-5 text-body-sm text-onpanelmuted">로그아웃</button>
        </form>
      </div>
    </div>
  );
}
