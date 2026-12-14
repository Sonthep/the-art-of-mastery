"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface Point {
  label: string;
  value: number | null;
}

const axisTick = { fill: "var(--muted)", fontSize: 11 };

function ChartTooltip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length || payload[0]!.value === null) return null;
  return (
    <div className="rounded-md border border-border bg-elevated px-3 py-2 text-xs shadow-lg">
      <p className="text-muted">{label}</p>
      <p className="mt-0.5 font-medium text-text">
        {payload[0]!.value} {unit}
      </p>
    </div>
  );
}

function DataTable({ data, unit, caption }: { data: Point[]; unit: string; caption: string }) {
  return (
    <details className="mt-2 text-xs text-muted">
      <summary className="cursor-pointer">ดูเป็นตาราง</summary>
      <table className="mt-2 w-full border-collapse">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th className="border-b border-border py-1 text-left font-medium">รายการ</th>
            <th className="border-b border-border py-1 text-right font-medium">ค่า ({unit})</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td className="border-b border-border/50 py-1">{d.label}</td>
              <td className="border-b border-border/50 py-1 text-right font-mono text-text">{d.value ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Single-series bar chart (magnitude). One hue, no legend, hover tooltip, table fallback. */
export function BarSeries({ data, unit, caption, height = 220, horizontal = false }: { data: Point[]; unit: string; caption: string; height?: number; horizontal?: boolean }) {
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <div style={{ height }} role="img" aria-label={caption}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, bottom: 0, left: horizontal ? 8 : -16 }} barCategoryGap={horizontal ? 4 : 2}>
            <CartesianGrid stroke="var(--border)" strokeOpacity={0.6} vertical={horizontal} horizontal={!horizontal} />
            {horizontal ? (
              <>
                <XAxis type="number" tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="label" tick={axisTick} axisLine={false} tickLine={false} width={110} />
              </>
            ) : (
              <>
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
              </>
            )}
            <Tooltip cursor={{ fill: "var(--elevated)", opacity: 0.6 }} content={<ChartTooltip unit={unit} />} />
            <Bar dataKey="value" fill="var(--accent)" radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} stroke="var(--surface)" strokeWidth={1} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable data={data} unit={unit} caption={caption} />
    </figure>
  );
}

/** Single-series line chart for change over time. */
export function LineSeries({ data, unit, caption, domain, height = 200 }: { data: Point[]; unit: string; caption: string; domain?: [number, number]; height?: number }) {
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <div style={{ height }} role="img" aria-label={caption}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="var(--border)" strokeOpacity={0.6} vertical={false} />
            <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
            <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={domain} allowDecimals={false} />
            <Tooltip cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }} content={<ChartTooltip unit={unit} />} />
            <Line type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} dot={{ r: 4, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable data={data} unit={unit} caption={caption} />
    </figure>
  );
}
