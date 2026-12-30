"use client";

import { useMemo, useRef, useState } from "react";
import { Bold, List, ListOrdered, Quote, Redo2, Undo2 } from "lucide-react";

type Command = "bold" | "insertUnorderedList" | "insertOrderedList" | "formatBlock" | "undo" | "redo";

export function NoticeEditor({ initialContent = "", initialCharacters = 0 }: { initialContent?: string; initialCharacters?: number }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);
  // 입력마다 초기 HTML을 다시 적용하면 편집 중인 내용과 선택 범위가 사라진다.
  const initialHtml = useMemo(() => ({ __html: initialContent }), [initialContent]);
  const [content, setContent] = useState(initialContent);
  const [characters, setCharacters] = useState(initialCharacters);

  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return;

    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      selectionRef.current = range.cloneRange();
    }
  }

  function restoreSelection() {
    const selection = window.getSelection();
    const range = selectionRef.current;
    if (!selection || !range) return;

    selection.removeAllRanges();
    selection.addRange(range);
  }

  function syncContent() {
    const editor = editorRef.current;
    if (!editor) return;
    setContent(editor.innerHTML);
    setCharacters((editor.textContent ?? "").trim().length);
  }

  function run(command: Command, value?: string) {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, value);
    syncContent();
    rememberSelection();
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
    syncContent();
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-borderblue bg-card soft-card focus-within:border-accent">
      <div className="grid grid-cols-6 gap-2 border-b border-divider bg-tint/60 p-2 max-[350px]:grid-cols-3">
        <select
          aria-label="글자 크기"
          defaultValue="p"
          onPointerDown={rememberSelection}
          onChange={(event) => {
            run("formatBlock", event.target.value);
            event.target.value = "p";
          }}
          className="col-span-full min-h-11 rounded-lg border border-borderblue bg-card px-3 text-title-3 font-bold text-fg"
        >
          <option value="p">본문</option>
          <option value="h3">소제목</option>
          <option value="h2">큰 제목</option>
        </select>
        <ToolbarButton label="굵게" onClick={() => run("bold")}><Bold size={18} aria-hidden /></ToolbarButton>
        <ToolbarButton label="글머리 목록" onClick={() => run("insertUnorderedList")}><List size={18} aria-hidden /></ToolbarButton>
        <ToolbarButton label="번호 목록" onClick={() => run("insertOrderedList")}><ListOrdered size={18} aria-hidden /></ToolbarButton>
        <ToolbarButton label="인용문" onClick={() => run("formatBlock", "blockquote")}><Quote size={18} aria-hidden /></ToolbarButton>
        <ToolbarButton label="실행 취소" onClick={() => run("undo")}><Undo2 size={18} aria-hidden /></ToolbarButton>
        <ToolbarButton label="다시 실행" onClick={() => run("redo")}><Redo2 size={18} aria-hidden /></ToolbarButton>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        dangerouslySetInnerHTML={initialHtml}
        role="textbox"
        aria-multiline="true"
        aria-label="공지 내용"
        data-placeholder="공지 내용을 입력하세요"
        onInput={() => {
          syncContent();
          rememberSelection();
        }}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onPaste={handlePaste}
        className="notice-editor min-h-[220px] break-keep p-4 text-body leading-relaxed text-copy [overflow-wrap:anywhere]"
      />
      <input type="hidden" name="content" value={content} />
      <div className="flex items-center justify-between gap-3 border-t border-divider px-3 py-2 text-caption text-subtle">
        <span className="break-keep">굵기와 제목 크기는 상세 화면에도 그대로 적용됩니다</span>
        <span className="shrink-0 tabular-nums">{characters.toLocaleString()}자</span>
      </div>
    </div>
  );
}

function ToolbarButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={onClick} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-card text-muted hover:text-accent-strong">
      {children}
    </button>
  );
}
