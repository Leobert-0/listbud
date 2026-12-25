import type { Usage } from "@listbud/domain";
import { lazy, Suspense } from "react";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { Skeleton } from "../../primitives/skeleton";

/** Recharts is large, so it loads with the first chart and not with the app. */
const TrendLine = lazy(() => import("./TrendLine"));

/** `value` is in centavos when the unit is "peso". */
export type TrendPoint = { id: string; label: string; value: number };
type Props = {
  /** What the line shows, for screen readers. */
  label: string;
  /** Oldest first, two or more. */
  points: readonly TrendPoint[];
  unit: "peso" | Usage["unit"];
};

export function TrendChart({ label, points, unit }: Props) {
  const { formatPesos, formatPesosShort } = useDomainHelpers();
  const exact = (value: number) => (unit === "peso" ? formatPesos(value) : `${value} ${unit}`);
  const short = (value: number) => (unit === "peso" ? formatPesosShort(value) : String(value));
  return (
    <div>
      <Suspense fallback={<Skeleton shape="chart" />}>
        <TrendLine title={label} points={points} exact={exact} short={short} />
      </Suspense>
      {/* A table does not shrink to one pixel, so the box around it hides it. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {points.map(({ id, label: when, value }) => (
              <tr key={id}>
                <th scope="row">{when}</th>
                <td>{exact(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
