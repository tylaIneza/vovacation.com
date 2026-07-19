"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface RankedBarChartProps {
  data: Record<string, string | number>[];
  labelKey: string;
  valueKey: string;
  color: string;
}

export function RankedBarChart({ data, labelKey, valueKey, color }: RankedBarChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No bookings yet.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 40)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
      >
        <CartesianGrid horizontal={false} stroke="#E2E8F0" strokeDasharray="3 3" />
        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 12 }} />
        <YAxis
          type="category"
          dataKey={labelKey}
          axisLine={false}
          tickLine={false}
          width={140}
          tick={{ fill: "#1E293B", fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: "#F1F5F9" }}
          contentStyle={{ borderRadius: 8, borderColor: "#E2E8F0", fontSize: 13 }}
        />
        <Bar dataKey={valueKey} fill={color} radius={[0, 4, 4, 0]} maxBarSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}
