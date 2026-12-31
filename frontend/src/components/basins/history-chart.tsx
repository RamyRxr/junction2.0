"use client";

import {
  CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { EmptyState } from "@/components/common/page";
import { thresholdFor } from "@/domain/quality";
import { DAY } from "@/domain/simulation";
import { timeTicks, valueTicks } from "@/domain/ticks";
import type { Parameter, Sample, WaterType } from "@/domain/types";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

interface HistoryChartProps {
  samples: Sample[];
  parameter: Parameter;
  waterType: WaterType;
}

const TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

export function HistoryChart(props: HistoryChartProps) {
  const { t } = usePreferences();
  return props.samples.length > 0 ? <Chart {...props} /> : <EmptyState>{t("common.noReadings")}</EmptyState>;
}

function Chart({ samples, parameter, waterType }: HistoryChartProps) {
  const { t, format } = usePreferences();
  const { thresholds } = useFarmData();
  const threshold = thresholdFor(parameter, waterType, thresholds);
  const data = samples.map(({ at, values }) => ({ at, value: values[parameter] }));

  const values = data.map(({ value }) => value);
  const bounds = [threshold.optimalMin, threshold.optimalMax].filter((b): b is number => b !== null);
  const { optimalMin, optimalMax } = threshold;
  // An open-ended optimal zone still needs some height to be visible.
  const low = Math.min(...values, ...bounds, optimalMin === null && optimalMax !== null ? optimalMax * 0.9 : Infinity);
  const high = Math.max(...values, ...bounds, optimalMax === null && optimalMin !== null ? optimalMin * 1.1 : -Infinity);
  const yTicks = valueTicks(low, high);
  const domain: [number, number] = [yTicks[0], yTicks[yTicks.length - 1]];
  const tickDecimals = Math.max(...yTicks.map((tick) => String(tick).split(".")[1]?.length ?? 0));
  const from = data[0]?.at ?? 0;
  const to = data[data.length - 1]?.at ?? 1;
  const isShort = to - from <= DAY * 1.1;

  return (
    // Time runs left to right in both languages, like on the probes themselves.
    <div dir="ltr">
      <div className="h-64 sm:h-72" role="img" aria-label={`${t(`param.${parameter}`)}, ${format.dateTime(from)} – ${format.dateTime(to)}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <ReferenceArea
              y1={threshold.optimalMin ?? domain[0]}
              y2={threshold.optimalMax ?? domain[1]}
              fill="var(--normal)"
              fillOpacity={0.09}
            />
            {bounds.map((bound) => (
              <ReferenceLine key={bound} y={bound} stroke="var(--normal)" strokeOpacity={0.7} />
            ))}
            <XAxis
              dataKey="at" type="number" scale="time" domain={[from, to]} ticks={timeTicks(from, to)}
              tickFormatter={isShort ? format.time : format.date}
              tick={TICK} tickLine={false} axisLine={{ stroke: "var(--border)" }}
            />
            <YAxis
              domain={domain} width={44} tick={TICK} tickLine={false} axisLine={false} ticks={yTicks} interval={0}
              tickFormatter={(value: number) => format.number(value, tickDecimals)}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)" }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as (typeof data)[number] | undefined;
                if (!active || !point) return null;
                return (
                  <div className="rounded-md border bg-card px-3 py-2 text-sm shadow-md">
                    <p className="tabular font-semibold">{format.value(parameter, point.value)}</p>
                    <p className="text-muted-foreground">{format.dateTime(point.at)}</p>
                  </div>
                );
              }}
            />
            <Line
              dataKey="value" type="monotone" stroke="var(--primary)" strokeWidth={2} dot={data.length === 1}
              activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p dir="auto" className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
        <span className="h-3 w-5 rounded-sm border-y border-normal/70 bg-normal/15" aria-hidden="true" />
        {t("common.optimal")}
      </p>
    </div>
  );
}
