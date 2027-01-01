"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DEPARTMENTS, SEAL_TYPES, type Department, type SealType } from "@/types/seal";

export interface NewApplicationFormValues {
  applicantName: string;
  department: Department;
  sealType: SealType;
  reason: string;
}

interface NewApplicationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy: boolean;
  onSubmit: (input: NewApplicationFormValues) => void | Promise<void>;
}

const EMPTY = {
  applicantName: "",
  department: DEPARTMENTS[0] as Department,
  sealType: SEAL_TYPES[1] as SealType,
  reason: "",
};

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-xs text-[#A4514A]">{hint}</span>}
    </label>
  );
}

/** 新建用印申請抽屜：送出後自動進入部門審核，儀表板即時更新 */
export function NewApplicationDrawer({ open, onOpenChange, busy, onSubmit }: NewApplicationDrawerProps) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.applicantName.trim()) return setError("請填寫申請人姓名");
    if (!form.reason.trim()) return setError("請填寫申請事由");
    try {
      await onSubmit({ ...form, applicantName: form.applicantName.trim(), reason: form.reason.trim() });
      setForm(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "送出失敗，請稍後再試");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>新建用印申請</SheetTitle>
          <SheetDescription>送出後將自動進入「部門審核」，並同步更新 KPI、漏斗與日曆。</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            <Field label="申請人">
              <Input
                value={form.applicantName}
                onChange={(e) => update("applicantName", e.target.value)}
                placeholder="例如：王小明"
                maxLength={30}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="所屬部門">
                <Select
                  value={form.department}
                  onChange={(e) => update("department", e.target.value as Department)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="用印類型">
                <Select value={form.sealType} onChange={(e) => update("sealType", e.target.value as SealType)}>
                  {SEAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="申請事由">
              <Textarea
                value={form.reason}
                onChange={(e) => update("reason", e.target.value)}
                placeholder="請描述用印文件名稱、用途與附件說明"
                maxLength={300}
              />
            </Field>
            {error && (
              <p className="rounded-xl bg-[#F6DEDB] px-3 py-2 text-sm text-[#A4514A]" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-200/70 bg-white/80 px-6 py-4">
            <Button
              variant="outline"
              className="h-10 rounded-xl"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              取消
            </Button>
            <Button type="submit" variant="default" className="h-10 rounded-xl" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              送出申請
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
