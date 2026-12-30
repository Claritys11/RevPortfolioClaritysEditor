import Link from "next/link";
import { AchievementOrderList } from "@/components/admin/achievement-order-list";
import { Button } from "@/components/ui/button";
import { getAchievementsSnapshot } from "@/lib/editor-content";

export default async function AchievementsAdmin() {
  const snapshot = await getAchievementsSnapshot();
  const rows = snapshot.value;
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Achievements <span className="meta">{rows.length}</span></h1>
        <Button asChild><Link href="/admin/achievements/new">New achievement</Link></Button>
      </div>
      <AchievementOrderList
        key={rows.map((r) => r.id).join()}
        hasCustomOrder={false}
        expectedHash={snapshot.hash}
        initial={rows.map((r) => ({ id: r.id, title: r.title, date: r.date ?? "undated", imageUrl: r.imageUrl }))}
      />
    </div>
  );
}
