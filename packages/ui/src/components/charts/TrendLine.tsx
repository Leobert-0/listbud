import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartTokens, readToken } from "../../tokens";
import type { TrendPoint } from "./TrendChart";

/** The same as the chart skeleton, so nothing moves when the line arrives. */
const HEIGHT_PX = 160;

type Props = {
  title: string;
  points: readonly TrendPoint[];
  exact: (value: number) => string;
  short: (value: number) => string;
};

/** The only file that draws with Recharts. TrendChart loads it. */
export default function TrendLine({ title, points, exact, short }: Props) {
  const line = readToken(chartTokens.current);
  const grid = readToken(chartTokens.grid);
  const tick = { fill: readToken(chartTokens.label), fontSize: "var(--text-micro)" };
  return (
    <ResponsiveContainer width="100%" height={HEIGHT_PX}>
      <LineChart
        data={[...points]}
        title={title}
        accessibilityLayer
        margin={{ top: 28, right: 20, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={grid} />
        <XAxis
          dataKey="id"
          tickFormatter={(_id, index) => points[index]?.label ?? ""}
          tick={tick}
          tickLine={false}
          axisLine={false}
          padding={{ left: 12, right: 12 }}
          interval={0}
        />
        <YAxis
          domain={[0, "auto"]}
          tickCount={3}
          tickFormatter={short}
          tick={tick}
          tickLine={false}
          axisLine={false}
          width="auto"
        />
        <Tooltip
          isAnimationActive={false}
          cursor={{ stroke: grid }}
          content={({ active, payload }) => {
            const point: TrendPoint | undefined = payload?.[0]?.payload;
            return active && point ? (
              <p className="on-dark grid rounded-sm bg-navy px-3 py-2 text-caption text-on-dark">
                <span className="font-semibold tabular">{exact(point.value)}</span>
                <span className="text-on-dark-muted">{point.label}</span>
              </p>
            ) : null;
          }}
        />
        <Line
          dataKey="value"
          type="linear"
          stroke={line}
          strokeWidth={2}
          dot={{ r: 4, fill: line, stroke: readToken("--color-surface"), strokeWidth: 2 }}
          activeDot={{ r: 6 }}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="value"
            content={({ x, y, index, value }) =>
              index === points.length - 1 ? (
                <text
                  x={Number(x) + 12}
                  y={Number(y) - 12}
                  textAnchor="end"
                  fill={readToken("--color-ink")}
                  fontSize="var(--text-caption)"
                  fontWeight={600}
                  // An edge in the colour of the card, so that a grid line does not cross the number.
                  stroke={readToken("--color-surface")}
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {exact(Number(value))}
                </text>
              ) : null
            }
          />
        </Line>
      </LineChart>
    </ResponsiveContainer>
  );
}
