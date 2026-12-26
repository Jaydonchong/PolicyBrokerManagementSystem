import { useId, type ReactNode } from 'react';
import './styles.scss';

export interface ChartPoint {
  label: string;
  value: number;
}

export interface AnalyticsChartProps {
  title: string;
  titleContent?: ReactNode;
  kind: 'line' | 'bar';
  points: ChartPoint[];
}

export function AnalyticsChart({ title, titleContent, kind, points }: AnalyticsChartProps) {
  const id = useId();
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = 480;
  const height = 200;
  const left = 32;
  const right = 12;
  const top = 12;
  const bottom = 35;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (index: number) => left + (plotWidth * (index + 0.5)) / Math.max(1, points.length);
  const y = (value: number) => top + plotHeight * (1 - value / max);
  return (
    <section className="q-surface q-chart" aria-labelledby={id}>
      <h3 id={id}>{titleContent ?? title}</h3>
      {points.length ? (
        <svg
          className="q-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}, ${kind} chart. Values are available in the data table.`}
        >
          {[0, 0.5, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1={left}
                x2={width - right}
                y1={y(max * fraction)}
                y2={y(max * fraction)}
                className="q-gridline"
              />
              <text x={left - 5} y={y(max * fraction) + 3} textAnchor="end">
                {Number((max * fraction).toFixed(1))}
              </text>
            </g>
          ))}
          {kind === 'line' && (
            <polyline
              points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(' ')}
              className="q-chart-line"
            />
          )}
          {points.map((point, index) => (
            <g key={`${point.label}-${index}`}>
              {kind === 'bar' ? (
                <rect
                  className="q-chart-mark"
                  x={x(index) - (plotWidth / Math.max(1, points.length)) * 0.3}
                  y={y(point.value)}
                  width={(plotWidth / Math.max(1, points.length)) * 0.6}
                  height={Math.max(0, y(0) - y(point.value))}
                  rx="2"
                />
              ) : (
                <circle className="q-chart-mark" cx={x(index)} cy={y(point.value)} r="3" />
              )}
              {(points.length <= 8 || index % Math.ceil(points.length / 8) === 0) && (
                <text x={x(index)} y={height - 12} textAnchor="middle">
                  {point.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      ) : (
        <div className="q-empty">No data available.</div>
      )}
      <details className="q-chart-data">
        <summary>View data</summary>
        <table className="q-table">
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={index}>
                <td>{point.label}</td>
                <td>{point.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
