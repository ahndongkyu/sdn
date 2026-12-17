import { redirect } from "next/navigation";
import { isAdmin, isManager, isOperator } from "@/lib/data/auth";
import { getManagerTitles } from "@/lib/data/titles";
import { getMembers } from "@/lib/data/members";
import { ManagerTitles, type StaffRow } from "@/components/settings/manager-titles";
import { PageHeader } from "@/components/ui/page-header";

// 운영진은 조회만, 운영자 이상은 편집. 관리자는 명단에 표시하지 않는다.
export default async function ManagersPage() {
  const [manager, operator, admin] = await Promise.all([isManager(), isOperator(), isAdmin()]);
  if (!manager) redirect("/more");

  const [titles, members] = await Promise.all([getManagerTitles(), getMembers()]);
  const rank = { operator: 0, manager: 1 } as const;
  const staff: StaffRow[] = members
    .filter((m): m is typeof m & { role: StaffRow["role"] } => m.role === "manager" || m.role === "operator")
    .map((m) => ({ id: m.id, name: m.name, role: m.role, title: m.title }))
    .sort((a, b) => rank[a.role] - rank[b.role] || a.name.localeCompare(b.name, "ko"));
  const candidates = operator
    ? members.filter((m) => m.role === "member").map((m) => ({ id: m.id, name: m.name, position1: m.position1 }))
    : [];

  return (
    <div>
      <div className="mb-4">
        <PageHeader back="/more" title="운영진 관리" />
      </div>
      <ManagerTitles titles={titles} staff={staff} candidates={candidates} canEdit={operator} isAdmin={admin} />
    </div>
  );
}
