"use client";

import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  ListChecks,
  Package,
  Receipt,
  ShoppingCart,
  Stamp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { key: "workbench", label: "工作台", icon: LayoutDashboard },
  { key: "meetings", label: "會議安排", icon: CalendarDays },
  { key: "tasks", label: "行政任務", icon: ListChecks },
  { key: "assets", label: "資產台賬", icon: Package },
  { key: "procurement", label: "採購申請", icon: ShoppingCart },
  { key: "seal", label: "用印管理", icon: Stamp },
  { key: "expense", label: "費用報銷", icon: Receipt },
  { key: "review", label: "數據複盤", icon: BarChart3 },
] as const;

export type NavKey = (typeof NAV_ITEMS)[number]["key"];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  activeKey: NavKey;
  onSelect: (key: NavKey) => void;
}

function NavList({ activeKey, onSelect, onClick }: { activeKey: NavKey; onSelect: (key: NavKey) => void; onClick?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV_ITEMS.map((item) => {
        const active = item.key === activeKey;
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => { onSelect(item.key); onClick?.(); }}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
              active
                ? "bg-slate-800 font-semibold text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-900/5 hover:text-slate-900",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 pb-6 pt-6">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#6B8BA4] text-white shadow-sm">
        <Stamp className="h-4.5 w-4.5" />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-900">行政管理工作台</p>
        <p className="text-[11px] text-slate-500">Admin Workbench</p>
      </div>
    </div>
  );
}

/** 左側導航：桌面固定顯示，手機版為可收合的覆蓋式選單 */
export function Sidebar({ open, onClose, activeKey, onSelect }: SidebarProps) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-white/80 bg-white/70 backdrop-blur-sm lg:flex">
        <Brand />
        <NavList activeKey={activeKey} onSelect={onSelect} />
        <div className="px-5 py-4 text-[11px] text-slate-400">© 2027 行政管理 MVP</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="關閉選單"
            className="absolute inset-0 bg-slate-900/30"
            onClick={onClose}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-[#F7F8FA] shadow-2xl">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-900/5"
                aria-label="收合選單"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavList activeKey={activeKey} onSelect={onSelect} onClick={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
