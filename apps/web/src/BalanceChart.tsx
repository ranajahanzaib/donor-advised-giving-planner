import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import { money } from "../../../packages/grant-engine";
export default function BalanceChart({
  points,
}: {
  points: { month: string; balance: number }[];
}) {
  return (
    <div
      className="balance-chart"
      role="img"
      aria-label="Projected monthly balance. Exact values are available below."
    >
      <ResponsiveContainer width="100%" height={190}>
        <AreaChart
          data={points}
          margin={{ top: 12, right: 8, bottom: 4, left: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--border)"
            strokeDasharray="3 4"
          />
          <YAxis hide domain={[0, "auto"]} />
          <Tooltip
            formatter={(value) => money(Number(value))}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              color: "var(--ink)",
            }}
          />
          <Area
            type="linear"
            dataKey="balance"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill="#82a787"
            fillOpacity={0.2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
