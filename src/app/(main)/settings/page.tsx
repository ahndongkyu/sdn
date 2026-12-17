import { PushToggle } from "@/components/push/push-toggle";
import { ThemeToggle } from "@/components/settings/theme-toggle";
import { PageHeader } from "@/components/ui/page-header";

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader back="/more" title="설정" />

      <div>
        <div className="mb-2 ml-1 text-caption text-subtle">화면</div>
        <div className="overflow-hidden rounded-xl border border-line bg-card soft-card">
          <ThemeToggle />
        </div>
      </div>

      <div>
        <div className="mb-2 ml-1 text-caption text-subtle">알림</div>
        <div className="overflow-hidden rounded-xl border border-line bg-card soft-card">
          <PushToggle />
        </div>
      </div>
    </div>
  );
}
