import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import { isAdmin } from "@/lib/data/auth";
import { getManagerTitles } from "@/lib/data/titles";
import { getMembers } from "@/lib/data/members";
import { ManagerTitles } from "@/components/settings/manager-titles";
import { PageHeader } from "@/components/ui/page-header";

export default async function ManagersPage() {
  if (!(await isAdmin())) redirect("/more"); // 관리자 전용

  const [titles, members] = await Promise.all([getManagerTitles(), getMembers()]);
  const managers = members
    .filter((m) => m.role === "manager")
    .map((m) => ({ id: m.id, name: m.name, position1: m.position1, title: m.title }));

  return (
    <div>
      <div className="mb-4">
        <PageHeader back="/more" title="운영진 관리" description={<><Shield size={13} className="mr-1 inline align-[-2px]" aria-hidden />관리자 전용 · 세부 직책(감독·총무·주장)은 권한이 같고 표시용이에요.</>} />
      </div>
      <ManagerTitles titles={titles} managers={managers} />
    </div>
  );
}
