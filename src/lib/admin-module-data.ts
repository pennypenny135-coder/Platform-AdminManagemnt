import { DEPARTMENTS } from "@/types/seal";

/** 行政管理工作台 — 其餘七個模組的資料型別與示範資料 */
export interface MeetingRow {
  id: string;
  title: string;
  date: string;
  time: string;
  room: string;
  host: string;
  attendees: number;
  category: string;
  status: string;
}

export interface AdminTaskRow {
  id: string;
  title: string;
  owner: string;
  department: string;
  dueDate: string;
  priority: string;
  status: string;
}

export interface AssetRow {
  id: string;
  name: string;
  category: string;
  department: string;
  custodian: string;
  purchaseDate: string;
  value: number;
  status: string;
}

export interface ProcurementRow {
  id: string;
  item: string;
  category: string;
  department: string;
  applicant: string;
  amount: number;
  date: string;
  status: string;
}

export interface ExpenseRow {
  id: string;
  applicant: string;
  department: string;
  category: string;
  amount: number;
  date: string;
  status: string;
}

export interface ReportRow {
  id: string;
  name: string;
  module: string;
  owner: string;
  updatedAt: string;
  format: string;
}

export const MEETING_CATEGORIES = ["管理例會", "專案研討", "供應商會議", "培訓", "面試", "其他"] as const;
export const MEETING_ROOMS = ["一號會議室", "二號會議室", "三號會議室", "線上會議", "接待室"] as const;
export const MEETING_STATUSES = ["已確認", "待確認", "已舉行", "已取消"] as const;

export const TASK_PRIORITIES = ["高", "中", "低"] as const;
export const TASK_STATUSES = ["待處理", "進行中", "已完成"] as const;

export const ASSET_CATEGORIES = ["電腦設備", "辦公家具", "打印掃描", "會議設備", "車輛", "其他"] as const;
export const ASSET_STATUSES = ["在用", "閒置", "維修中", "已報廢"] as const;

export const PROCUREMENT_CATEGORIES = ["辦公用品", "資訊設備", "設施維護", "市場物料", "外包服務", "其他"] as const;
export const PROCUREMENT_STATUSES = ["待審批", "已批准", "已駁回", "已完成"] as const;

export const EXPENSE_CATEGORIES = ["差旅交通", "餐飲交際", "辦公採購", "培訓進修", "設備維修", "其他"] as const;
export const EXPENSE_STATUSES = ["待審核", "已核准", "已付款", "已駁回"] as const;

export const REPORT_FORMATS = ["Excel", "PDF", "儀表板", "CSV"] as const;

export const DEPARTMENT_LIST = DEPARTMENTS;

function dateAt(now: Date, dayOffset: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function monthDay(now: Date, day: number, monthDelta = 0): string {
  const d = new Date(now.getFullYear(), now.getMonth() + monthDelta, Math.min(day, 28));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function buildDemoMeetings(now: Date): MeetingRow[] {
  return [
    { id: "MTG-001", title: "週一行政管理例會", date: dateAt(now, 0), time: "09:30", room: "一號會議室", host: "林運營", attendees: 8, category: "管理例會", status: "已確認" },
    { id: "MTG-002", title: "Q3 預算檢討會", date: dateAt(now, 1), time: "14:00", room: "二號會議室", host: "陳美玲", attendees: 6, category: "管理例會", status: "已確認" },
    { id: "MTG-003", title: "供應商年度續約洽談", date: dateAt(now, 2), time: "10:00", room: "接待室", host: "李志豪", attendees: 4, category: "供應商會議", status: "待確認" },
    { id: "MTG-004", title: "辦公室搬遷專案研討", date: dateAt(now, 3), time: "15:30", room: "一號會議室", host: "王曉彤", attendees: 10, category: "專案研討", status: "已確認" },
    { id: "MTG-005", title: "新進員工入職培訓", date: dateAt(now, 5), time: "11:00", room: "三號會議室", host: "張慧敏", attendees: 12, category: "培訓", status: "已確認" },
    { id: "MTG-006", title: "市場部候選人面試", date: dateAt(now, 6), time: "16:00", room: "線上會議", host: "陳美玲", attendees: 3, category: "面試", status: "待確認" },
    { id: "MTG-007", title: "資訊安全與用印規範培訓", date: dateAt(now, -3), time: "14:30", room: "線上會議", host: "王曉彤", attendees: 18, category: "培訓", status: "已舉行" },
    { id: "MTG-008", title: "上月行政服務檢討", date: dateAt(now, -6), time: "09:30", room: "一號會議室", host: "林運營", attendees: 7, category: "管理例會", status: "已舉行" },
    { id: "MTG-009", title: "固定資產盤點協調會", date: dateAt(now, -9), time: "10:30", room: "二號會議室", host: "李志豪", attendees: 5, category: "專案研討", status: "已舉行" },
    { id: "MTG-010", title: "物業管理月度對接", date: dateAt(now, 8), time: "09:00", room: "接待室", host: "李志豪", attendees: 3, category: "供應商會議", status: "已確認" },
    { id: "MTG-011", title: "年度員工體檢安排會", date: dateAt(now, -12), time: "15:00", room: "三號會議室", host: "張慧敏", attendees: 4, category: "其他", status: "已取消" },
  ];
}

export function buildDemoAdminTasks(now: Date): AdminTaskRow[] {
  return [
    { id: "AT-001", title: "核對本月辦公室租金及管理費單據", owner: "李志豪", department: "綜合部", dueDate: dateAt(now, -2), priority: "高", status: "待處理" },
    { id: "AT-002", title: "整理 Q3 固定資產盤點差異報告", owner: "王曉彤", department: "財務部", dueDate: dateAt(now, -1), priority: "高", status: "進行中" },
    { id: "AT-003", title: "確認用印審批權限名單更新", owner: "林運營", department: "綜合部", dueDate: dateAt(now, 0), priority: "高", status: "待處理" },
    { id: "AT-004", title: "安排新進員工工位與門禁卡", owner: "張慧敏", department: "人事部", dueDate: dateAt(now, 1), priority: "中", status: "進行中" },
    { id: "AT-005", title: "採購一批 A4 影印紙及文具", owner: "李志豪", department: "綜合部", dueDate: dateAt(now, 2), priority: "低", status: "待處理" },
    { id: "AT-006", title: "彙整各部門費用報銷月度分析", owner: "王曉彤", department: "財務部", dueDate: dateAt(now, 3), priority: "中", status: "待處理" },
    { id: "AT-007", title: "更新供應商合約到期提醒表", owner: "陳美玲", department: "市場部", dueDate: dateAt(now, 4), priority: "中", status: "已完成" },
    { id: "AT-008", title: "轉換一號會議室投影設備", owner: "李志豪", department: "綜合部", dueDate: dateAt(now, -4), priority: "高", status: "已完成" },
    { id: "AT-009", title: "月度用印台賬與紙本歸檔", owner: "林運營", department: "綜合部", dueDate: dateAt(now, -5), priority: "中", status: "已完成" },
    { id: "AT-010", title: "年度消防設備檢查預約", owner: "李志豪", department: "綜合部", dueDate: dateAt(now, 7), priority: "中", status: "待處理" },
    { id: "AT-011", title: "審核市場部展會物料採購單", owner: "陳美玲", department: "市場部", dueDate: dateAt(now, 5), priority: "高", status: "進行中" },
  ];
}

export function buildDemoAssets(now: Date): AssetRow[] {
  return [
    { id: "AS-0001", name: "MacBook Pro 16\"", category: "電腦設備", department: "產品部", custodian: "陳志豪", purchaseDate: monthDay(now, 12, -8), value: 18900, status: "在用" },
    { id: "AS-0002", name: "Dell 顯示器 27\"", category: "電腦設備", department: "產品部", custodian: "陳志豪", purchaseDate: monthDay(now, 12, -8), value: 3200, status: "在用" },
    { id: "AS-0003", name: "辦公室全景影印機", category: "打印掃描", department: "綜合部", custodian: "李志豪", purchaseDate: monthDay(now, 8, -18), value: 42800, status: "在用" },
    { id: "AS-0004", name: "會議室互動白板 75\"", category: "會議設備", department: "綜合部", custodian: "林運營", purchaseDate: monthDay(now, 5, -14), value: 26500, status: "在用" },
    { id: "AS-0005", name: "人體工學辦公椅 × 10", category: "辦公家具", department: "綜合部", custodian: "張慧敏", purchaseDate: monthDay(now, 18, -22), value: 18000, status: "在用" },
    { id: "AS-0006", name: "公司行政車輛（七人座）", category: "車輛", department: "綜合部", custodian: "李志豪", purchaseDate: monthDay(now, 3, -30), value: 265000, status: "在用" },
    { id: "AS-0007", name: "攜帶式投影機", category: "會議設備", department: "市場部", custodian: "陳美玲", purchaseDate: monthDay(now, 20, -16), value: 8900, status: "維修中" },
    { id: "AS-0008", name: "舊款桌上型電腦 × 4", category: "電腦設備", department: "人事部", custodian: "張慧敏", purchaseDate: monthDay(now, 10, -40), value: 22400, status: "閒置" },
    { id: "AS-0009", name: "條碼掃描器", category: "打印掃描", department: "財務部", custodian: "王曉彤", purchaseDate: monthDay(now, 14, -26), value: 2400, status: "在用" },
    { id: "AS-0010", name: "舊式傳真機", category: "辦公家具", department: "綜合部", custodian: "李志豪", purchaseDate: monthDay(now, 6, -48), value: 4800, status: "已報廢" },
    { id: "AS-0011", name: "高階會議視訊鏡頭", category: "會議設備", department: "綜合部", custodian: "林運營", purchaseDate: monthDay(now, 22, -6), value: 7600, status: "在用" },
    { id: "AS-0012", name: "活動用折疊桌 × 6", category: "辦公家具", department: "市場部", custodian: "陳美玲", purchaseDate: monthDay(now, 16, -12), value: 9600, status: "閒置" },
  ];
}

export function buildDemoProcurements(now: Date): ProcurementRow[] {
  return [
    { id: "PR-2027-001", item: "A4 影印紙 80g（50 箱）", category: "辦公用品", department: "綜合部", applicant: "李志豪", amount: 9800, date: dateAt(now, -1), status: "已批准" },
    { id: "PR-2027-002", item: "会议室 wireless 麥克風組", category: "資訊設備", department: "綜合部", applicant: "李志豪", amount: 14500, date: dateAt(now, 0), status: "待審批" },
    { id: "PR-2027-003", item: "春季展會背板與展架製作", category: "市場物料", department: "市場部", applicant: "陳美玲", amount: 32000, date: dateAt(now, -3), status: "已完成" },
    { id: "PR-2027-004", item: "空調系統季度保養", category: "設施維護", department: "綜合部", applicant: "李志豪", amount: 8600, date: dateAt(now, 1), status: "待審批" },
    { id: "PR-2027-005", item: "財務憑證收納盒及標籤", category: "辦公用品", department: "財務部", applicant: "王曉彤", amount: 2300, date: dateAt(now, -5), status: "已完成" },
    { id: "PR-2027-006", item: "外部會計顧問季度的服務", category: "外包服務", department: "財務部", applicant: "王曉彤", amount: 45000, date: dateAt(now, -7), status: "已批准" },
    { id: "PR-2027-007", item: "新人筆記型電腦 × 2", category: "資訊設備", department: "產品部", applicant: "陳志豪", amount: 34000, date: dateAt(now, 2), status: "待審批" },
    { id: "PR-2027-008", item: "茶水間咖啡機耗材補充", category: "辦公用品", department: "人事部", applicant: "張慧敏", amount: 4200, date: dateAt(now, -9), status: "已駁回" },
    { id: "PR-2027-009", item: "緊急出口指示燈更換", category: "設施維護", department: "綜合部", applicant: "李志豪", amount: 5600, date: dateAt(now, -11), status: "已完成" },
    { id: "PR-2027-010", item: "品牌宣傳品印刷", category: "市場物料", department: "市場部", applicant: "陳美玲", amount: 12800, date: dateAt(now, 3), status: "待審批" },
  ];
}

export function buildDemoExpenses(now: Date): ExpenseRow[] {
  return [
    { id: "EX-0001", applicant: "陳美玲", department: "市場部", category: "差旅交通", amount: 3850, date: dateAt(now, -1), status: "待審核" },
    { id: "EX-0002", applicant: "李志豪", department: "綜合部", category: "設備維修", amount: 2400, date: dateAt(now, -2), status: "已付款" },
    { id: "EX-0003", applicant: "王曉彤", department: "財務部", category: "培訓進修", amount: 6800, date: dateAt(now, -3), status: "已核准" },
    { id: "EX-0004", applicant: "陳志豪", department: "產品部", category: "餐飲交際", amount: 1680, date: dateAt(now, -4), status: "已付款" },
    { id: "EX-0005", applicant: "張慧敏", department: "人事部", category: "辦公採購", amount: 1250, date: dateAt(now, 0), status: "待審核" },
    { id: "EX-0006", applicant: "林運營", department: "綜合部", category: "差旅交通", amount: 4920, date: dateAt(now, -6), status: "已付款" },
    { id: "EX-0007", applicant: "陳美玲", department: "市場部", category: "餐飲交際", amount: 3200, date: dateAt(now, -8), status: "已駁回" },
    { id: "EX-0008", applicant: "王曉彤", department: "財務部", category: "辦公採購", amount: 890, date: dateAt(now, -10), status: "已付款" },
    { id: "EX-0009", applicant: "李志豪", department: "綜合部", category: "差旅交通", amount: 2150, date: dateAt(now, -12), status: "已核准" },
    { id: "EX-0010", applicant: "張慧敏", department: "人事部", category: "培訓進修", amount: 5400, date: dateAt(now, 1), status: "待審核" },
  ];
}

export function buildDemoReports(now: Date): ReportRow[] {
  const today = dateAt(now, 0);
  return [
    { id: "RP-01", name: "月度行政服務與用印統計", module: "數據複盤", owner: "王曉彤", updatedAt: today, format: "Excel" },
    { id: "RP-02", name: "固定資產台賬與折舊明細", module: "資產台賬", owner: "王曉彤", updatedAt: today, format: "Excel" },
    { id: "RP-03", name: "各部門費用報銷分析", module: "費用報銷", owner: "王曉彤", updatedAt: dateAt(now, -2), format: "PDF" },
    { id: "RP-04", name: "採購審批時效與預算執行", module: "採購申請", owner: "林運營", updatedAt: dateAt(now, -3), format: "儀表板" },
    { id: "RP-05", name: "會議室使用率與日程明細", module: "會議安排", owner: "李志豪", updatedAt: dateAt(now, -4), format: "CSV" },
    { id: "RP-06", name: "行政任務按時完成率", module: "行政任務", owner: "林運營", updatedAt: dateAt(now, -5), format: "儀表板" },
  ];
}
