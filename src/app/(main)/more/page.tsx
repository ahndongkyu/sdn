import Link from "next/link";
import {
  User, Users, Megaphone, Wallet, Shield, CalendarPlus, UserPlus, UserCheck,
  Settings, LogOut, ChevronRight,
} from "lucide-react";
import { getMyProfile } from "@/lib/data/auth";
import { getMembers } from "@/lib/data/members";
import { getPendingCount } from "@/lib/data/approvals";
import { signOut } from "@/lib/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { appVersion } from "@/lib/app-version";
import { ROLE_LABEL, isManagerRole, type Role } from "@/lib/roles";

export default async function MorePage() {
  const profile = await getMyProfile();
  const member = (profile?.members ?? null) as
    | { id: string; name: string; role: string; position1?: string; title?: string | null }
    | null;
  const isManager = isManagerRole(member?.role);
  // 내 카드에는 직책이 있으면 직책, 없으면 권한을 보여준다
  const myBadge = member?.title ?? (isManager ? ROLE_LABEL[member!.role as Role] : null);
  const [members, pendingCount] = await Promise.all([getMembers(), isManager ? getPendingCount() : Promise.resolve(0)]);

  return (
    <div className="space-y-4">
      <h1 className="text-title-1 font-bold text-fg">더보기</h1>

      {/* 프로필 미니 */}
      <Link
        href={member ? `/members/${member.id}` : "/more"}
        className="profile-card flex items-center gap-3 rounded-xl p-4"
      >
        <Avatar size={46} onDark />
        <div className="relative flex-1">
          <div className="text-body font-medium text-white">
            {member?.name ?? profile?.kakao_nickname ?? "회원"}
          </div>
          <div className="text-badge text-onpanelmuted">
            {member ? `${member.position1} · SDN` : "프로필 미연결"}
          </div>
        </div>
        {myBadge && <span className="relative rounded-xl bg-accent px-3 py-0.5 text-badge font-bold text-white">{myBadge}</span>}
      </Link>

      {/* 일반 메뉴 */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
        {member && <Row icon={<User size={20} className="text-accent" />} label="내 프로필" href={`/members/${member.id}`} />}
        <Row icon={<Users size={20} className="text-accent" />} label="회원 목록" href="/members" right={`${members.length}명`} />
        <Row icon={<Megaphone size={20} className="text-accent" />} label="공지사항" href="/notices" />
        <Row icon={<Wallet size={20} className="text-subtle" />} label="회비" disabled badge="준비중" last />
      </div>

      {/* 운영진 전용 */}
      {isManager && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-body-sm font-bold text-muted">
            <Shield size={14} aria-hidden /> 운영진 전용
          </div>
          <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
            <Row icon={<UserCheck size={20} className="text-accent" />} label="가입 승인" href="/admin/approvals" right={pendingCount > 0 ? `${pendingCount}명 대기` : undefined} dot={pendingCount > 0} />
            <Row icon={<CalendarPlus size={20} className="text-accent" />} label="경기 일정 관리" href="/matches" />
            <Row icon={<UserPlus size={20} className="text-accent" />} label="회원 관리" href="/admin/members" />
            <Row icon={<Shield size={20} className="text-accent" />} label="운영진 관리" href="/admin/managers" />
            <Row icon={<Settings size={20} className="text-accent" />} label="팀 설정 (유니폼·시즌)" href="/admin/team" last />
          </div>
        </div>
      )}

      {/* 푸터 */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
        <Row icon={<Settings size={20} className="text-muted" />} label="설정" href="/settings" />
        <form action={signOut}>
          <button type="submit" className="flex min-h-12 w-full items-center gap-3 px-4 py-3">
            <LogOut size={20} className="text-muted" aria-hidden />
            <span className="flex-1 text-left text-body font-medium text-muted">로그아웃</span>
          </button>
        </form>
      </div>

      <footer className="select-none pt-0.5 text-center" aria-label={`앱 버전 ${appVersion}`}>
        <div className="text-badge font-bold tracking-[0.16em] text-faint">SDN FC</div>
        <div className="text-badge text-subtle">APP VERSION {appVersion}</div>
      </footer>
    </div>
  );
}

function Row({
  icon, label, href, right, disabled, badge, dot, last,
}: {
  icon: React.ReactNode;
  label: string;
  href?: string;
  right?: string;
  disabled?: boolean;
  badge?: string;
  dot?: boolean;
  last?: boolean;
}) {
  const content = (
    <div className={`flex min-h-12 items-center gap-3 px-4 py-3 ${last ? "" : "border-b border-divider"}`}>
      {icon}
      <span className={`flex-1 text-body font-medium ${disabled ? "text-muted" : "text-fg"}`}>{label}</span>
      {right && <span className={`text-body-sm ${dot ? "font-bold text-danger" : "text-muted"}`}>{right}</span>}
      {dot && <span className="h-2 w-2 rounded-full bg-danger" />}
      {badge && (
        <span className="rounded-xl border border-line bg-sunken px-2 py-0.5 text-badge text-muted">
          {badge}
        </span>
      )}
      {!disabled && <ChevronRight size={16} className="text-faint" />}
    </div>
  );
  if (href && !disabled) return <Link href={href}>{content}</Link>;
  return content;
}
