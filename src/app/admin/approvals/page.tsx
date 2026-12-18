import { getApprovalMembers, getPendingProfiles, getLinkedMemberIds } from "@/lib/data/approvals";
import { ApprovalRow } from "@/components/admin/approval-row";
import { PageHeader } from "@/components/ui/page-header";

export default async function ApprovalsPage() {
  const [pending, members, linked] = await Promise.all([
    getPendingProfiles(),
    getApprovalMembers(),
    getLinkedMemberIds(),
  ]);

  const approvalMembers = members.map((m) => ({
    id: m.id,
    name: m.name,
    position1: m.position1,
    member_numbers: m.member_numbers,
    recordGames: m.recordGames,
    linked: linked.has(m.id),
  }));

  return (
    <div className="space-y-4">
      <PageHeader back="/more" title={<>가입 승인 <span className="font-medium text-muted">{pending.length}</span></>} />

      <p className="text-body-sm text-muted">
        이름이 명단과 같으면 <span className="font-medium text-accent">연결 후보</span>를 먼저 확인하세요. 포지션·등번호·기존 참여 기록을 비교한 뒤 연결하고, 명단에 없거나 다른 동명이인일 때만 <span className="font-medium text-accent">새 회원 등록</span>을 선택하세요.
      </p>

      {pending.length === 0 ? (
        <div className="rounded-xl border border-divider bg-card soft-card px-4 py-12 text-center text-body-sm text-muted">
          승인 대기 중인 회원이 없어요.
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map((p) => (
            <ApprovalRow key={p.id} profile={p} members={approvalMembers} />
          ))}
        </div>
      )}
    </div>
  );
}
