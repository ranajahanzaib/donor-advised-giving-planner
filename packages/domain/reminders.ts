import type { Grant } from "../grant-engine";
export interface ReminderPreferences {
  enabled: boolean;
  daysBefore: number;
  timeZone: string;
  emailEnabled?: boolean;
}
export const defaultReminders: ReminderPreferences = {
  enabled: true,
  daysBefore: 3,
  timeZone: "UTC",
};
export interface Reminder {
  id: string;
  title: string;
  date: string;
  grantId?: string;
}
interface ReminderWorkspace {
  asOf: string;
  grants: Grant[];
  selected: string[];
  notifications: Record<string, string>;
  reminderPreferences?: ReminderPreferences;
}
export function localDay(now: Date, zone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value || "";
    return [get("year"), get("month"), get("day")].join("-");
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
export function shiftDay(day: string, n: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function remindersDue(
  w: ReminderWorkspace,
  now = new Date(),
  evidenceDates: Record<string, string> = {},
): Reminder[] {
  const p = w.reminderPreferences || defaultReminders;
  if (!p.enabled) return [];
  const day = localDay(now, p.timeZone),
    limit = shiftDay(day, p.daysBefore);
  const out: Reminder[] = [];
  for (const g of w.grants) {
    if (g.status === "planned" && g.date <= limit)
      out.push({
        id: g.id,
        title:
          g.date < day ? "Overdue recommendation" : "Upcoming recommendation",
        date: g.date,
        grantId: g.id,
      });
  }
  const year = +day.slice(0, 4),
    month = +day.slice(5, 7);
  const quarter = Math.floor((month - 1) / 3) + 1;
  const end = new Date(Date.UTC(year, quarter * 3, 0))
    .toISOString()
    .slice(0, 10);
  if (shiftDay(end, -7) <= day)
    out.push({
      id: "quarter:" + year + ":" + quarter,
      title: "Quarterly giving review",
      date: end,
    });
  if (month === 12 && day >= year + "-12-24")
    out.push({
      id: "year:" + year,
      title: "Year-end giving review",
      date: year + "-12-31",
    });
  const age = Math.floor((Date.parse(day) - Date.parse(w.asOf)) / 86400000);
  if (age >= 30)
    out.push({
      id: "balance:" + w.asOf,
      title: "Refresh reported balance",
      date: shiftDay(w.asOf, 30),
    });
  for (const ein of w.selected) {
    const retrieved = evidenceDates[ein]?.slice(0, 10);
    if (
      retrieved &&
      Math.floor((Date.parse(day) - Date.parse(retrieved)) / 86400000) >= 90
    ) {
      const period = Math.floor(
        (Date.parse(day) - Date.parse(retrieved)) / 86400000 / 90,
      );
      out.push({
        id: "evidence:" + ein + ":" + retrieved + ":" + period,
        title: "Review charity evidence",
        date: day,
      });
    }
  }
  return out.filter(
    (r) =>
      w.notifications[r.id] !== "dismissed" &&
      (!w.notifications[r.id] || w.notifications[r.id] <= day),
  );
}
