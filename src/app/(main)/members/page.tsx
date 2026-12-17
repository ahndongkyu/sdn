import Link from "next/link";
import { UserPlus } from "lucide-react";
import { getMembers } from "@/lib/data/members";
import { getMyProfile } from "@/lib/data/auth";
import { MemberList } from "@/components/member/member-list";
import { isManagerRole } from "@/lib/roles";

export default async function MembersPage() {
  const [members, profile] = await Promise.all([getMembers(), getMyProfile()]);
  const role = (profile?.members as { role?: string } | null)?.role;
  const isManager = isManagerRole(role);

  const roster = members;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-title-1 font-bold text-fg">
          멤버 <span className="font-medium text-muted">{roster.length}</span>
        </h1>
        {isManager && (
          <Link href="/admin/members/new" className="flex min-h-11 items-center gap-1 rounded-xl bg-accent px-4 text-body-sm font-bold text-white">
            <UserPlus size={15} /> 회원 등록
          </Link>
        )}
      </div>

      {roster.length === 0 ? (
        <div className="rounded-xl border border-divider bg-card soft-card px-4 py-10 text-center text-body-sm text-muted">
          아직 등록된 회원이 없어요.
        </div>
      ) : (
        <MemberList members={roster} />
      )}
    </div>
  );
}
