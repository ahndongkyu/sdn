import { redirect } from "next/navigation";
import { KakaoLoginButton } from "@/components/auth/kakao-login-button";
import { getMyProfile } from "@/lib/data/auth";

export default async function LoginPage() {
  const profile = await getMyProfile();
  const member = profile?.members as { status?: string } | null;
  if (profile?.member_id && member?.status === "active") redirect("/");
  if (profile?.member_id) redirect("/inactive");
  if (profile) redirect("/pending"); // 로그인했으나 승인 전

  return (
    <div className="app-shell flex items-center justify-center p-4">
      <div className="hero-card w-full rounded-2xl px-6 py-14 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo/wordmark-white.png" alt="SDN FOOTBALL CLUB" className="relative mx-auto mb-12 h-14 w-auto" />

        <div className="relative">
          <KakaoLoginButton />
        </div>

        <p className="text-badge leading-relaxed text-onpanelmuted">
          SDN 회원만 이용할 수 있어요.
          <br />
          가입은 운영진에게 문의해주세요.
        </p>
      </div>
    </div>
  );
}
