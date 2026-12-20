import { useSyncExternalStore } from "react";
import { charities } from "../../../packages/charity-matcher";
import type { ReminderPreferences } from "../../../packages/domain/reminders";
import {
  addMonths,
  allocate,
  generate,
  reconcile,
  type Grant,
  type Rule,
} from "../../../packages/grant-engine";
export interface State {
  balance: number;
  asOf: string;
  reserve: number;
  goal: number;
  sponsor: string;
  nickname?: string;
  minimumGrant?: number;
  geography?: string;
  preferSmall?: boolean;
  revenueCeiling?: number;
  interests: string[];
  selected: string[];
  rules: Rule[];
  grants: Grant[];
  saved: string[];
  theme: "light" | "dark";
  offset: number;
  notifications: Record<string, string>;
  reminderPreferences?: ReminderPreferences;
  onboarded: boolean;
}
export const today = () => new Date().toISOString().slice(0, 10);
export function demo(): State {
  const start = today(),
    picks = ["Food security", "Education", "Animal welfare", "Healthcare"].map(
      (c) => charities.find((x) => x.cause === c)!.ein,
    );
  const amounts = allocate(150000, [40, 30, 20, 10]);
  const rules = picks.map((ein, i) => ({
    id: "demo" + i,
    ein,
    cents: amounts[i],
    start,
    end: addMonths(start, 11),
    frequency: "monthly" as const,
  }));
  return {
    balance: 2400000,
    asOf: start,
    reserve: 600000,
    goal: 1800000,
    sponsor: "Fidelity Charitable",
    interests: ["Food security", "Education", "Animal welfare", "Healthcare"],
    selected: picks,
    rules,
    grants: [
      ...generate(rules),
      {
        id: "demo-history",
        ruleId: "demo-history",
        ein: picks[0],
        cents: 75000,
        date: addMonths(start, -1),
        frequency: "once",
        status: "disbursed",
        notes: "Example reported activity",
      },
    ],
    saved: picks,
    theme: "light",
    offset: 0,
    notifications: {},
    onboarded: true,
  };
}
const key = "grant-out-club-v1";
let state: State = (() => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || demo();
  } catch {
    return demo();
  }
})();
const listeners = new Set<() => void>();
export function update(p: Partial<State>) {
  state = { ...state, ...p };
  localStorage.setItem(key, JSON.stringify(state));
  listeners.forEach((f) => f());
}
export function reset() {
  state = demo();
  localStorage.setItem(key, JSON.stringify(state));
  listeners.forEach((f) => f());
}
export function get() {
  return state;
}
export function useStore() {
  return useSyncExternalStore((f) => {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, get);
}
export function totals(s: State) {
  return reconcile(s.balance, s.reserve, s.grants, s.asOf);
}
export function setRules(rules: Rule[]) {
  const s = get(),
    historical = s.grants.filter((g) => g.status !== "planned");
  const generated = generate(rules).filter(
    (g) =>
      !historical.some(
        (h) => h.id === g.id || (h.ein === g.ein && h.date === g.date),
      ),
  );
  const grants = [...historical, ...generated].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  if (reconcile(s.balance, s.reserve, grants, s.asOf).shortfall)
    throw Error("Plan exceeds the available balance after reserve.");
  update({ rules, grants, selected: [...new Set(rules.map((r) => r.ein))] });
}
