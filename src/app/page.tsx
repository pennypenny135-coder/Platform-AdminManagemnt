import { SealDashboard } from "@/components/seal/seal-dashboard";
import { WorkspaceProvider } from "@/lib/workspace-store";

/** 首頁為行政管理工作台，8 個模組共用同一份本機持久化資料 */
export default function HomePage() {
  return (
    <WorkspaceProvider>
      <SealDashboard />
    </WorkspaceProvider>
  );
}
