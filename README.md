# 行政管理工作台 · 用印管理（MVP）

技術棧：Next.js 16（App Router）· TypeScript · Tailwind CSS · Recharts · Radix Dialog · Drizzle ORM · PostgreSQL

## 本地啟動

```bash
# 1. 確認 .env 內 DATABASE_URL 指向本機 PostgreSQL
#    DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db

# 2. 套用資料表（Drizzle）
npx drizzle-kit push

# 3. 開發模式
npm run dev        # http://localhost:3000

# 或正式建置
npm run build && npm run start
```

首次開啟頁面（或呼叫 `GET /api/seal/state`）時，系統會自動寫入 28 筆種子數據與 5 筆待辦。

## Supabase 版本

`supabase/seal_schema.sql` 為可直接在 Supabase SQL Editor 執行的 PostgreSQL 建表語句，
包含 `seal_applications`、`approval_logs`、`admin_todos` 與 RLS 政策（anon 無權限，authenticated 可讀寫）。

## 數據一致性規則

| 指標 | 計算方式（`src/lib/seal-metrics.ts`） |
| --- | --- |
| 本月用印申請總數 | 申請日落在本月的單據數 |
| 已審批 / 審批中 / 已駁回 | 本月單據依 `status` 分組；三者加總 = 總數 |
| 部門 / 印章類型分布 | 本月單據依欄位分組，加總必等於總數 |
| 審批漏斗 | 本月單據中「曾進入該節點」的數量（來自 `approval_logs` 狀態機紀錄） |
| 逾期待處理 | `status = 審批中` 且最後一次流轉距今 > 3 天，依等待天數由大至小排序 |

頁首的「數據一致性校驗」徽章會即時檢查上述加總關係。

## 審批狀態機（`src/lib/seal-state-machine.ts`）

```
提交申請 → 部門審核 ──通過──→ 行政審核 ──通過──→ 完成用印（已通過）
               │                    │
               └────駁回────→ 已駁回 ←────駁回────┘
```

## 測試流程

1. 開啟首頁，確認 4 張 KPI、漏斗、日曆、分布與逾期清單皆有資料。
2. 點右上角 **「+ 新建用印申請」**，填寫申請人與事由後送出 → 申請列表新增一筆，漏斗「提交申請」與「部門審核」人數 +1，KPI「本月用印申請」與「審批中」+1。
3. 在申請列表找到一筆 **審批中** 單據，點 **查看** 開啟詳情抽屜。
4. 點 **「通過（推入下一關）」**：若位於部門審核，會推入行政審核（時間軸新增紀錄）；若位於行政審核，則變為「已通過」，漏斗「完成用印」+1。
5. 對另一筆審批中單據點 **「駁回」**：狀態變為已駁回，KPI「已駁回」+1，審批中 -1。
6. 逾期區可點 **催辦** 觀察已發送提示；待辦清單可新增項目並勾選完成。

> 注意：本月資料以系統日期的「當月」為準。每月初（例如 1 日）本月資料會集中在當天，屬於預期行為。
