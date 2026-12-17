import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { getNotices } from "@/lib/data/notices";
import { getMyProfile } from "@/lib/data/auth";
import { formatDateKo } from "@/lib/format";
import { noticePlainText } from "@/lib/notice-content";
import { isManagerRole } from "@/lib/roles";

export default async function NoticesPage() {
  const [notices, profile] = await Promise.all([getNotices(), getMyProfile()]);
  const role = (profile?.members as { role?: string } | null)?.role;
  const isManager = isManagerRole(role);

  return (
    <div className="space-y-4">
      <PageHeader back="/more" title="공지사항" right={isManager && (
        <Link href="/admin/notices/new" className="flex min-h-11 items-center gap-1 rounded-xl bg-accent px-4 text-body-sm font-bold text-white">
          <Plus size={16} aria-hidden /> 작성
        </Link>
      )} />

      <section>
        {notices.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card px-4 py-12 text-center">
            <div className="text-body font-bold text-fg">아직 등록된 공지가 없어요</div>
            <div className="text-caption text-muted">새로운 팀 소식이 등록되면 여기에 표시돼요</div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-card soft-card">
            {notices.map((notice, index) => (
              <Link
                key={notice.id}
                href={`/notices/${notice.id}`}
                className={`tap group relative flex min-w-0 items-center gap-3 px-4 py-4 ${index < notices.length - 1 ? "border-b border-divider" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <strong className="truncate text-body font-bold text-fg">{notice.title}</strong>
                    {index === 0 && <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-tint px-2 text-badge font-bold text-accent-strong">최신</span>}
                  </div>
                  {notice.content && <p className="mt-1 line-clamp-2 text-body-sm text-muted">{noticePlainText(notice.content)}</p>}
                  <div className="mt-2 flex items-center gap-1.5 text-caption text-muted">
                    <span>{notice.members?.name ?? "운영진"}</span>
                    <span className="text-faint">·</span>
                    <span>{formatDateKo(notice.created_at.slice(0, 10)).full}</span>
                    <span className="text-faint">·</span>
                    <span>조회 {notice.view_count.toLocaleString()}</span>
                  </div>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
