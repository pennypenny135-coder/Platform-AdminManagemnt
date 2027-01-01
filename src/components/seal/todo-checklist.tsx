"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { TodoItem } from "@/types/seal";
import { formatShortDateKey } from "@/components/seal/seal-shared";
import { cn } from "@/lib/utils";

interface TodoChecklistProps {
  todos: TodoItem[];
  todayKey: string;
  onAdd: (title: string, dueDate: string) => void;
  onToggle: (id: number, done: boolean) => void;
  onRemove: (id: number) => void;
}

/** 下一步行動：可勾選清單；到期日為「今天」以紅字高亮 */
export function TodoChecklist({ todos, todayKey, onAdd, onToggle, onRemove }: TodoChecklistProps) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(todayKey);
  const [error, setError] = useState<string | null>(null);

  const openCount = todos.filter((t) => !t.done).length;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("請輸入待辦內容");
    onAdd(title.trim(), dueDate);
    setTitle("");
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>下一步行動</CardTitle>
          <CardDescription>尚有 {openCount} 項未完成</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 pt-0">
        <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="新增待辦事項…"
            maxLength={120}
            aria-label="新增待辦事項"
            className="flex-1"
          />
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="到期日"
            className="sm:w-40"
          />
          <Button type="submit" variant="blue" className="h-9 rounded-xl">
            <Plus className="h-4 w-4" />
            新增
          </Button>
        </form>
        {error && <p className="text-xs text-[#A4514A]">{error}</p>}

        <ul className="flex flex-col divide-y divide-slate-200/70 overflow-hidden rounded-xl border border-slate-200/70 bg-white/60">
          {todos.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-slate-500">目前沒有待辦事項</li>
          )}
          {todos.map((todo) => {
            const isToday = todo.dueDate === todayKey && !todo.done;
            const isPastDue = todo.dueDate < todayKey && !todo.done;
            return (
              <li key={todo.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/80">
                <input
                  type="checkbox"
                  checked={todo.done}
                  onChange={(e) => void onToggle(todo.id, e.target.checked)}
                  aria-label={`標記「${todo.title}」為${todo.done ? "未完成" : "已完成"}`}
                  className="h-4 w-4 shrink-0 cursor-pointer accent-[#6B8BA4]"
                />
                <span
                  className={cn(
                    "flex-1 text-sm",
                    todo.done ? "text-slate-400 line-through" : "text-slate-800",
                  )}
                >
                  {todo.title}
                </span>
                <span
                  className={cn(
                    "shrink-0 text-xs tabular-nums",
                    isToday || isPastDue ? "font-semibold text-[#C2403A]" : "text-slate-500",
                  )}
                >
                  {isToday ? "今天到期" : isPastDue ? `已逾期 · ${formatShortDateKey(todo.dueDate)}` : `到期 ${formatShortDateKey(todo.dueDate)}`}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(todo.id)}
                  aria-label={`刪除「${todo.title}」`}
                  title="刪除待辦"
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-[#F6DEDB]/70 hover:text-[#A4514A]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
