import { CALENDAR_TONE_LABELS, type CalendarData, type CalendarTone } from "@/lib/seal-metrics";
import { PALETTE } from "@/components/seal/seal-shared";

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];
const TONE_ORDER: CalendarTone[] = ["blue", "orange", "green", "coral"];
const TONE_COLOR: Record<CalendarTone, string> = {
  blue: PALETTE.blue,
  orange: PALETTE.orange,
  green: PALETTE.sage,
  coral: PALETTE.coral,
};

interface SealCalendarProps {
  data: CalendarData;
  today: number;
}

export function SealCalendar({ data, today }: SealCalendarProps) {
  const cells = [
    ...Array.from({ length: data.firstWeekday }, () => null),
    ...data.days,
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm font-semibold text-slate-800">
          {data.year} 年 {data.month} 月
        </p>
        <p className="text-xs text-slate-500">本月共 {data.days.reduce((s, d) => s + d.total, 0)} 筆</p>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            週{w}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isToday = cell.day === today;
          const dots = TONE_ORDER.filter((t) => cell.tones[t] > 0);
          const title = TONE_ORDER.filter((t) => cell.tones[t] > 0)
            .map((t) => `${CALENDAR_TONE_LABELS[t]}：${cell.tones[t]} 件`)
            .join("\n");
          return (
            <div
              key={cell.day}
              title={title || "當日無紀錄"}
              className={
                "flex aspect-square flex-col items-center justify-center rounded-lg text-xs transition-colors " +
                (isToday
                  ? "bg-slate-800 font-semibold text-white"
                  : cell.total > 0
                    ? "bg-white/90 text-slate-800 ring-1 ring-slate-200/80"
                    : "text-slate-500 hover:bg-white/60")
              }
            >
              <span className="tabular-nums">{cell.day}</span>
              <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                {dots.slice(0, 4).map((t) => (
                  <span
                    key={t}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: isToday ? "#FFFFFF" : TONE_COLOR[t] }}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
        {TONE_ORDER.map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: TONE_COLOR[t] }} />
            {CALENDAR_TONE_LABELS[t]}
          </span>
        ))}
      </div>
    </div>
  );
}
