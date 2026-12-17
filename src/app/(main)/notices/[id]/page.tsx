import Link from "next/link";
import { notFound } from "next/navigation";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
import { getNotice } from "@/lib/data/notices";
import { isManager } from "@/lib/data/auth";
import { deleteNotice } from "@/lib/actions/notices";
import { formatDateKo } from "@/lib/format";
import { noticeContentHtml } from "@/lib/notice-content";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { NoticeViewCount } from "@/components/notice/notice-view-count";
import { PageHeader } from "@/components/ui/page-header";

export default async function NoticeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [notice, manager] = await Promise.all([getNotice(id), isManager()]);
  if (!notice) notFound();

  return (
    <div className="space-y-4">
      <PageHeader back="/notices" title="공지사항" right={manager && <>
        <Link href={`/admin/notices/${id}/edit`} aria-label="공지 수정" className="flex size-11 items-center justify-center rounded-xl text-muted">
          <Pencil size={18} aria-hidden />
        </Link>
        <form action={deleteNotice}>
          <input type="hidden" name="id" value={id} />
          <ConfirmSubmit message="이 공지를 삭제하시겠습니까?" className="flex size-11 items-center justify-center rounded-xl text-danger">
            <Trash2 size={18} aria-hidden /><span className="sr-only">공지 삭제</span>
          </ConfirmSubmit>
        </form>
      </>} />

      <article className="overflow-hidden rounded-3xl border border-divider bg-card soft-card">
        <header className="notice-detail-header px-5 pb-5 pt-5">
          <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white btn-glow"><Megaphone size={18} /></span>
          <h1 className="text-title-2 font-extrabold leading-7 tracking-[-0.025em] text-fg">{notice.title}</h1>
          <div className="mt-3 flex items-center gap-1.5 text-badge text-subtle">
            <span>{notice.members?.name ?? "운영진"}</span>
            <span>·</span>
            <span>{formatDateKo(notice.created_at.slice(0, 10)).full}</span>
            <span>·</span>
            <NoticeViewCount noticeId={id} initialCount={notice.view_count} />
          </div>
        </header>
        <div className="border-t border-divider px-5 py-5">
          <div className="notice-content" dangerouslySetInnerHTML={{ __html: noticeContentHtml(notice.content) }} />
        </div>
      </article>
    </div>
  );
}
