import { BellRing, Send } from "lucide-react";
import { createNotice } from "@/lib/actions/notices";
import { NoticeEditor } from "@/components/notice/notice-editor";
import { PageHeader } from "@/components/ui/page-header";

export default function NewNoticePage() {
  return (
    <div className="space-y-5">
      <PageHeader back="/notices" close backLabel="작성 취소" title="공지 작성" />

      <form action={createNotice} className="space-y-4">
        <div>
          <label htmlFor="notice-title" className="mb-2 block text-caption font-bold text-muted">제목</label>
          <input
            id="notice-title"
            name="title"
            required
            maxLength={100}
            placeholder="공지 제목을 입력하세요"
            className="w-full rounded-2xl border border-borderblue bg-card px-4 py-4 text-title-3 font-bold text-fg outline-none soft-card placeholder:font-medium placeholder:text-faint focus:border-accent"
          />
        </div>

        <div>
          <label className="mb-2 block text-caption font-bold text-muted">내용</label>
          <NoticeEditor />
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-borderblue bg-tint px-4 py-3 text-caption text-muted">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-accent"><BellRing size={15} /></span>
          등록하면 전체 회원에게 새 공지 알림이 전송됩니다.
        </div>

        <button className="btn-glow flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-4 text-body-sm font-bold text-white">
          <Send size={16} /> 공지 등록
        </button>
      </form>
    </div>
  );
}
