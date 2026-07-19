"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface MonthlyBarChartProps {
  data: Record<string, string | number>[];
  dataKey: string;
  color: string;
  valueFormatter?: (value: number) => string;
}

export function MonthlyBarChart({ data, dataKey, color, valueFormatter }: MonthlyBarChartProps) {
  if (data.every((d) => Number(d[dataKey]) === 0)) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No data yet for this period.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={224}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#64748B", fontSize: 12 }}
        />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 12 }} width={40} />
        <Tooltip
          cursor={{ fill: "#F1F5F9" }}
          contentStyle={{ borderRadius: 8, borderColor: "#E2E8F0", fontSize: 13 }}
          formatter={(value) => (valueFormatter ? valueFormatter(Number(value)) : value)}
        />
        <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}
