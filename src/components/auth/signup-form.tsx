"use client";

import { useState } from "react";
import { submitClaimName } from "@/lib/actions/approvals";
import { POSITION_COLOR } from "@/lib/position-colors";

const MAIN = ["FW", "MF", "DF", "GK"] as const;
const DETAIL: Record<string, [string, string][]> = {
  FW: [["WF", "윙어"], ["CF", "중앙 공격수"]],
  MF: [["CAM", "공격형 MF"], ["CM", "중앙 MF"], ["CDM", "수비형 MF"]],
  DF: [["SB", "측면 수비"], ["CB", "중앙 수비"]],
  GK: [],
};

export function SignupForm({
  defaultName,
  defaultPos1,
  defaultPos2,
  defaultNumRed,
  defaultNumBlue,
  submitted,
}: {
  defaultName: string;
  defaultPos1: string;
  defaultPos2: string;
  defaultNumRed: string;
  defaultNumBlue: string;
  submitted: boolean;
}) {
  const [p1, setP1] = useState(defaultPos1 || "MF");
  const [p2, setP2] = useState(defaultPos2 || "");
  const details = DETAIL[p1] ?? [];

  return (
    <form action={submitClaimName} className="relative space-y-4 text-left">
      <input type="hidden" name="position1" value={p1} />
      <input type="hidden" name="position2" value={details.length ? p2 : ""} />

      <div>
        <div className="mb-2 text-caption font-bold text-onpanelmuted">이름</div>
        <input
          name="name"
          required
          defaultValue={defaultName}
          placeholder="예: 홍길동"
          className="w-full rounded-xl border border-panel-soft bg-white/10 px-3 py-3 text-body-sm text-white placeholder:text-onpanelmuted"
        />
      </div>

      <div>
        <div className="mb-2 text-caption font-bold text-onpanelmuted">주 포지션</div>
        <div className="flex gap-1.5">
          {MAIN.map((m) => {
            const on = p1 === m;
            return (
              <button
                type="button"
                key={m}
                onClick={() => { setP1(m); setP2(""); }}
                className="flex-1 rounded-lg border py-2 text-body-sm font-bold"
                style={on ? { background: POSITION_COLOR[m], borderColor: "transparent", color: "#fff" } : { borderColor: "#33406a", background: "rgba(255,255,255,.05)", color: "#9fb0d0" }}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {details.length > 0 && (
        <div>
          <div className="mb-2 text-caption font-bold text-onpanelmuted">상세 포지션 <span className="text-panel-soft">(선택)</span></div>
          <div className="flex flex-wrap gap-1.5">
            {details.map(([v, l]) => {
              const on = p2 === v;
              return (
                <button
                  type="button"
                  key={v}
                  onClick={() => setP2(on ? "" : v)}
                  className={`rounded-full border px-3 py-2 text-caption font-medium ${on ? "border-transparent bg-accent text-white" : "border-panel-soft bg-white/5 text-onpanelmuted"}`}
                >
                  {v} · {l}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="mb-2 text-caption font-bold text-onpanelmuted">유니폼별 등번호 <span className="text-panel-soft">(선택)</span></div>
        <div className="flex gap-2">
          <NumberField uniform="빨검" color="#dc2f3c" name="num_red" defaultValue={defaultNumRed} />
          <NumberField uniform="파랑" color="#1e4fd6" name="num_blue" defaultValue={defaultNumBlue} />
        </div>
      </div>

      <button className="mt-1 w-full rounded-xl bg-accent py-3 text-body-sm font-bold text-white">
        {submitted ? "수정하기" : "가입 신청하기"}
      </button>
    </form>
  );
}

function NumberField({ uniform, color, name, defaultValue }: { uniform: string; color: string; name: string; defaultValue: string }) {
  return (
    <div className="flex flex-1 items-center gap-2 rounded-xl border border-panel-soft bg-white/[0.06] px-3 py-2">
      <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: color }} />
      <span className="shrink-0 text-caption text-onpanelmuted">{uniform}</span>
      <input
        name={name}
        type="number"
        inputMode="numeric"
        defaultValue={defaultValue}
        placeholder="번호"
        className="w-full min-w-0 border-none bg-transparent py-0.5 text-right text-body-sm text-white placeholder:text-panel-soft outline-none"
      />
    </div>
  );
}
