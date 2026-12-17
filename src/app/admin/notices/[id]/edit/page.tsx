import { notFound } from "next/navigation";
import { Save } from "lucide-react";
import { getNotice } from "@/lib/data/notices";
import { updateNotice } from "@/lib/actions/notices";
import { noticeContentHtml, noticePlainText } from "@/lib/notice-content";
import { NoticeEditor } from "@/components/notice/notice-editor";
import { PageHeader } from "@/components/ui/page-header";

export default async function EditNoticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notice = await getNotice(id);
  if (!notice) notFound();

  const initialContent = noticeContentHtml(notice.content);

  return (
    <div className="space-y-5">
      <PageHeader back={`/notices/${id}`} close backLabel="수정 취소" title="공지 수정" />

      <form action={updateNotice} className="space-y-4">
        <input type="hidden" name="id" value={id} />

        <div>
          <label htmlFor="notice-title" className="mb-2 block text-caption font-bold text-muted">제목</label>
          <input
            id="notice-title"
            name="title"
            required
            maxLength={100}
            defaultValue={notice.title}
            className="w-full rounded-2xl border border-borderblue bg-card px-4 py-4 text-title-3 font-bold text-fg outline-none soft-card placeholder:font-medium placeholder:text-faint focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-2 block text-caption font-bold text-muted">내용</label>
          <NoticeEditor initialContent={initialContent} initialCharacters={noticePlainText(notice.content).length} />
        </div>

        <button className="btn-glow flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-body-sm font-bold text-white">
          <Save size={16} /> 수정 내용 저장
        </button>
        <p className="text-center text-badge text-subtle">공지 수정 시 별도의 푸시 알림은 발송되지 않습니다</p>
      </form>
    </div>
  );
}
