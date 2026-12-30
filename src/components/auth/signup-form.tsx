"use client";

import { useState } from "react";
import { submitClaimName } from "@/lib/actions/approvals";
import { POSITION_BADGE } from "@/lib/position-colors";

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
    <form action={submitClaimName} className="relative space-y-4 text-left max-[360px]:space-y-3">
      <input type="hidden" name="position1" value={p1} />
      <input type="hidden" name="position2" value={details.length ? p2 : ""} />

      <div>
        <label htmlFor="signup-name" className="mb-2 block text-body-sm font-bold text-onpanel">이름</label>
        <input
          id="signup-name"
          name="name"
          autoComplete="name"
          required
          defaultValue={defaultName}
          placeholder="예: 홍길동"
          className="min-h-11 w-full rounded-xl border border-panel-soft bg-white/10 px-3 text-title-3 text-white placeholder:text-onpanelmuted"
        />
      </div>

      <div>
        <div className="mb-2 text-body-sm font-bold text-onpanel">주 포지션</div>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="주 포지션">
          {MAIN.map((m) => {
            const on = p1 === m;
            return (
              <button
                type="button"
                key={m}
                aria-pressed={on}
                onClick={() => { setP1(m); setP2(""); }}
                className="min-h-11 rounded-xl border border-panel-soft bg-white/5 text-body-sm font-bold text-onpanelmuted"
                style={on ? { background: POSITION_BADGE[m].bg, color: POSITION_BADGE[m].fg } : undefined}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {details.length > 0 && (
        <div>
          <div className="mb-2 text-body-sm font-bold text-onpanel">상세 포지션 <span className="font-medium text-onpanelmuted">(선택)</span></div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="상세 포지션">
            {details.map(([v, l]) => {
              const on = p2 === v;
              return (
                <button
                  type="button"
                  key={v}
                  aria-pressed={on}
                  onClick={() => setP2(on ? "" : v)}
                  className={`min-h-11 rounded-xl border px-3 text-body-sm font-medium ${on ? "border-transparent bg-action text-white" : "border-panel-soft bg-white/5 text-onpanelmuted"}`}
                >
                  {v} · {l}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="mb-2 text-body-sm font-bold text-onpanel">유니폼별 등번호 <span className="font-medium text-onpanelmuted">(선택)</span></div>
        <div className="grid grid-cols-2 gap-2">
          <NumberField uniform="빨검" color="#dc2f3c" name="num_red" defaultValue={defaultNumRed} />
          <NumberField uniform="파랑" color="#1e4fd6" name="num_blue" defaultValue={defaultNumBlue} />
        </div>
      </div>

      <button type="submit" className="primary-button w-full">
        {submitted ? "수정하기" : "가입 신청하기"}
      </button>
    </form>
  );
}

function NumberField({ uniform, color, name, defaultValue }: { uniform: string; color: string; name: string; defaultValue: string }) {
  return (
    <label className="flex min-w-0 items-center gap-2 rounded-xl border border-panel-soft bg-white/[0.06] px-2">
      <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: color }} />
      <span className="shrink-0 text-body-sm text-onpanelmuted">{uniform}</span>
      <input
        aria-label={`${uniform} 등번호`}
        name={name}
        type="number"
        inputMode="numeric"
        defaultValue={defaultValue}
        placeholder="번호"
        className="min-h-11 min-w-0 flex-1 bg-transparent text-right text-title-3 text-white placeholder:text-onpanelmuted"
      />
    </label>
  );
}
