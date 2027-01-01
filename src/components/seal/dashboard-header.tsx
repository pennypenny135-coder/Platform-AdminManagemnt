"use client";

import { Database, Menu, Plus, ShieldCheck, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/admin/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";

interface DashboardHeaderProps {
  dateLabel: string;
  consistencyOk: boolean;
  onMenu: () => void;
  onCreate: () => void;
  onOpenDataManager: () => void;
  onToast: (m: string) => void;
  showCreateSeal: boolean;
}

export function DashboardHeader({
  dateLabel,
  consistencyOk,
  onMenu,
  onCreate,
  onOpenDataManager,
  onToast,
  showCreateSeal,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/80 bg-[#EEF1F4]/85 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          className="grid h-9 w-9 place-items-center rounded-xl border border-white/80 bg-white/80 text-slate-600 lg:hidden"
          aria-label="開啟選單"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">行政管理工作台</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>{dateLabel}</span>
            <span
              className={
                consistencyOk
                  ? "inline-flex items-center gap-1 rounded-full bg-[#E3EDE4] px-2 py-0.5 text-[11px] font-medium text-[#4B6B50]"
                  : "inline-flex items-center gap-1 rounded-full bg-[#F6DEDB] px-2 py-0.5 text-[11px] font-medium text-[#A4514A]"
              }
              title="KPI、漏斗、分布之間的數據一致性校驗"
            >
              {consistencyOk ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
              {consistencyOk ? "數據一致性校驗通過" : "數據一致性異常"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenDataManager}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/80 bg-white/80 px-3 text-xs font-medium text-slate-700 hover:bg-white"
          aria-label="數據管理：匯入、匯出或清除數據"
        >
          <Database className="h-4 w-4 text-[#6B8BA4]" />
          <span className="hidden md:inline">數據管理</span>
        </button>
        {showCreateSeal ? (
          <Button variant="default" size="default" onClick={onCreate} className="h-10 rounded-xl px-4 shadow-md">
            <Plus className="h-4 w-4" />
            新建用印申請
          </Button>
        ) : null}
        <ThemeToggle />
        <div className="pl-1">
          <AccountMenu onOpenDataManager={onOpenDataManager} onToast={onToast} />
        </div>
      </div>
    </header>
  );
}
