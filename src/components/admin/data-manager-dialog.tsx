"use client";

import { useRef, useState } from "react";
import { Database, Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog, Modal,
} from "@/components/admin/modules/shared";
import { FULL_COLLECTION_LABELS, countRows, useWorkspace } from "@/lib/workspace-store";

export function DataManagerDialog({
  open,
  onClose,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const { data, savedAt, exportJson, importJson, clearAll, resetDemo } = useWorkspace();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmKind, setConfirmKind] = useState<"clear" | "reset" | null>(null);
  const total = countRows(data);
  const keys = Object.keys(FULL_COLLECTION_LABELS) as Array<keyof typeof FULL_COLLECTION_LABELS>;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const result = importJson(text);
      onToast(result.message);
    } catch {
      onToast("讀取檔案失敗，請重試");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="數據管理" description="匯出／匯入／清除工作台資料｜所有資料保存在本機瀏覽器">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <Database className="h-4 w-4 text-[#6B8BA4]" />
              目前共 {total.toLocaleString("zh-HK")} 筆資料
            </span>
            <span className="text-slate-500">
              {savedAt ? `最後自動儲存：${new Date(savedAt).toLocaleTimeString("zh-HK")}` : "尚未儲存"}
            </span>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">備份與轉移</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => { exportJson(); onToast("已匯出完整工作台 JSON 備份"); }}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-4 text-left transition-colors hover:border-[#6B8BA4] hover:bg-[#E1EAF2]/40"
              >
                <Download className="mt-0.5 h-5 w-5 shrink-0 text-[#6B8BA4]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">匯出數據</p>
                  <p className="mt-1 text-xs text-slate-500">下載全部 9 個模組、帳戶清單與審批紀錄的 JSON 檔</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-4 text-left transition-colors hover:border-[#6B8BA4] hover:bg-[#E1EAF2]/40"
              >
                <Upload className="mt-0.5 h-5 w-5 shrink-0 text-[#6B8BA4]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">匯入數據</p>
                  <p className="mt-1 text-xs text-slate-500">選擇先前匯出的 JSON 備份，覆蓋並同步所有模組</p>
                </div>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label="選擇 JSON 備份檔"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">重置資料</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setConfirmKind("clear")}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#F6DEDB] bg-[#F6DEDB]/40 p-4 text-left transition-colors hover:bg-[#F6DEDB]/70"
              >
                <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-[#A4514A]" />
                <div>
                  <p className="text-sm font-semibold text-[#A4514A]">一鍵清除數據</p>
                  <p className="mt-1 text-xs text-[#A4514A]">清空全部業務資料與帳戶清單，從零開始錄入</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConfirmKind("reset")}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-4 text-left transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">恢復 Sample Data</p>
                  <p className="mt-1 text-xs text-slate-500">重新載入完整示範資料與 3 個示範帳戶</p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">各模組資料筆數</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="flex items-center justify-between rounded-lg border border-[#E1EAF2] bg-[#E1EAF2]/60 px-2.5 py-1.5 text-xs">
                <span className="text-[#3F5D76]">帳戶清單</span>
                <span className="font-semibold tabular-nums text-slate-900">{data.accounts.length}</span>
              </div>
              {keys.map((key) => (
                <div key={key} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs">
                  <span className="text-slate-600">{FULL_COLLECTION_LABELS[key]}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{data[key].length}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmKind === "clear"}
        onClose={() => setConfirmKind(null)}
        title="一鍵清除數據"
        description={`即將清空全部 ${total} 筆業務資料（含用印申請與審批紀錄、會議、任務、資產、採購、報銷、報表）及 ${data.accounts.length} 個帳戶，並取消目前身份，此操作無法復原。建議先按「匯出數據」建立備份。`}
        confirmLabel="確認清除全部數據"
        onConfirm={() => { clearAll(); onToast("已清除全部資料，可開始錄入、匯入備份或恢復 Sample Data"); }}
      />
      <ConfirmDialog
        open={confirmKind === "reset"}
        onClose={() => setConfirmKind(null)}
        title="恢復 Sample Data"
        description="將以完整示範資料覆蓋目前工作台內容，現有已錄入資料會被取代。"
        confirmLabel="確認恢復"
        danger={false}
        onConfirm={() => { resetDemo(); onToast("已恢復完整 Sample Data 與 3 個示範帳戶"); }}
      />
    </>
  );
}
