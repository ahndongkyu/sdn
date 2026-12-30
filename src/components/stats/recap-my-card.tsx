"use client";
/* eslint-disable no-restricted-syntax -- 공유 이미지용 카드라 전용 색·굵기를 쓴다 */

import { useEffect, useRef, useState } from "react";
import { Share2, Download, ImageIcon } from "lucide-react";
import type { MyRecap } from "@/lib/data/recap";
import { toast } from "@/lib/toast";

type Line = { value: string; label: string };

function lines(me: MyRecap): Line[] {
  return [
    { value: String(me.games), label: "경기" },
    { value: String(me.goals), label: "골" },
    { value: String(me.assists), label: "도움" },
    { value: `${me.attendRate}%`, label: "출석" },
  ];
}

function extra(me: MyRecap) {
  return [
    me.goalRank ? `팀 득점 ${me.goalRank}위` : null,
    me.myWinRate !== null ? `내가 뛴 경기 승률 ${me.myWinRate}%` : null,
  ].filter(Boolean).join(" · ");
}

// 공유 이미지는 수신자 테마와 관계없이 같은 모습 (1080×1350, 인스타·카톡 세로 비율)
async function drawCard(me: MyRecap, season: number): Promise<Blob> {
  await document.fonts.ready;
  const W = 1080, H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이미지를 만들 수 없어요");
  const font = getComputedStyle(document.body).fontFamily;
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left") => {
    ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y);
  };

  const bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
  bg.addColorStop(0, "#2e6bff"); bg.addColorStop(0.75, "#14213d"); bg.addColorStop(1, "#14213d");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.88, H * 0.08, 0, W * 0.88, H * 0.08, W * 0.55);
  glow.addColorStop(0, "rgba(244,166,192,0.45)"); glow.addColorStop(1, "rgba(244,166,192,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  if (me.number !== null) text(String(me.number), W - 60, H - 90, 520, "rgba(255,255,255,0.07)", 900, "right");

  text(`SDN FC · ${season} SEASON`, 90, 170, 40, "#a9c3ff", 800);
  ctx.font = `800 120px ${font}`;
  const nameSize = Math.min(120, 120 * (W - 180) / ctx.measureText(me.name).width);
  text(me.name, 90, 330, nameSize, "#ffffff", 800);
  text([me.number !== null ? `#${me.number}` : null, me.position2 || me.position1].filter(Boolean).join(" · "), 90, 410, 46, "rgba(255,255,255,0.75)", 600);

  const cells = lines(me);
  const cw = (W - 180 - 3 * 24) / 4;
  cells.forEach((c, i) => {
    const x = 90 + i * (cw + 24), y = 560;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath(); ctx.roundRect(x, y, cw, 220, 32); ctx.fill();
    text(c.value, x + cw / 2, y + 125, c.value.length > 3 ? 74 : 90, "#ffffff", 800, "center");
    text(c.label, x + cw / 2, y + 185, 34, "rgba(255,255,255,0.7)", 500, "center");
  });
  const more = extra(me);
  if (more) text(more, 90, 890, 40, "rgba(255,255,255,0.88)", 600);
  text("SDN FOOTBALL CLUB", 90, H - 100, 34, "rgba(255,255,255,0.55)", 700);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지 생성 실패"))), "image/png"));
}

export function RecapMyCard({ me, season }: { me: MyRecap; season: number }) {
  const [busy, setBusy] = useState(false);
  const [generated, setGenerated] = useState<{ url: string; file: File; canShare: boolean } | null>(null);
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  async function make() {
    setBusy(true);
    try {
      const blob = await drawCard(me, season);
      const file = new File([blob], `SDN_${season}_시즌카드_${me.name}.png`, { type: "image/png" });
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(blob);
      setGenerated({ url: urlRef.current, file, canShare: Boolean(navigator.canShare?.({ files: [file] })) });
    } catch { toast("카드 이미지를 만들지 못했어요. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }
  async function share() {
    if (!generated) return;
    try { await navigator.share({ files: [generated.file], title: `SDN ${season} 시즌 카드` }); }
    catch (error) { if ((error as Error).name !== "AbortError") toast("공유하지 못했어요. 이미지 저장을 이용해 주세요."); }
  }

  const more = extra(me);
  return (
    <section aria-label="내 시즌 카드" className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl p-4 text-white" style={{ background: "radial-gradient(circle at 85% 10%, rgba(244,166,192,.45), transparent 45%), linear-gradient(155deg, #245ee9, #14213d 75%)" }}>
        {me.number !== null && <span aria-hidden className="pointer-events-none absolute -bottom-5 right-3 text-display font-black leading-none text-white/[.08]">{me.number}</span>}
        <div className="text-caption font-bold text-white/90">SDN FC · {season} SEASON</div>
        <div className="mt-1 text-title-1 font-bold [overflow-wrap:anywhere]">
          {me.name} <span className="text-body-sm font-bold text-white/80">{[me.number !== null ? `#${me.number}` : null, me.position2 || me.position1].filter(Boolean).join(" · ")}</span>
        </div>
        <div className="relative mt-3 grid grid-cols-4 gap-2">
          {lines(me).map((c) => (
            <div key={c.label} className="rounded-xl bg-white/[.12] py-2 text-center text-title-3 font-extrabold tabular-nums min-[375px]:text-title-2">
              {c.value}<small className="block text-caption font-medium text-white/85">{c.label}</small>
            </div>
          ))}
        </div>
        {more && <p className="relative mt-3 break-keep text-body-sm text-white/90">{more}</p>}
      </div>

      {generated ? (
        <div className="flex gap-2">
          {generated.canShare && (
            <button type="button" onClick={() => void share()} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#fee500] text-body-sm font-bold text-[#191919]">
              <Share2 size={15} aria-hidden /> 공유하기
            </button>
          )}
          <a href={generated.url} download={generated.file.name} className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-line bg-card text-body-sm font-bold text-fg">
            <Download size={15} aria-hidden /> 이미지 저장
          </a>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => void make()} className="primary-button w-full disabled:opacity-60">
          <ImageIcon size={18} aria-hidden /> {busy ? "만드는 중…" : "카드 이미지로 공유하기"}
        </button>
      )}
    </section>
  );
}
