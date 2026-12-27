import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import './styles.scss';

export interface ChartPoint {
  label: string;
  value: number;
}

export interface AnalyticsChartProps {
  title: string;
  titleContent?: ReactNode;
  headerContent?: ReactNode;
  kind: 'line' | 'bar' | 'pie';
  points: ChartPoint[];
  valuePrefix?: string;
}

function pieSlicePath(start: number, end: number) {
  const position = (percent: number) => {
    const angle = (percent / 100) * Math.PI * 2 - Math.PI / 2;
    return `${100 + 90 * Math.cos(angle)} ${100 + 90 * Math.sin(angle)}`;
  };
  if (end - start >= 100) {
    return `M 100 10 A 90 90 0 1 1 100 190 A 90 90 0 1 1 100 10 Z`;
  }
  return `M 100 100 L ${position(start)} A 90 90 0 ${end - start > 50 ? 1 : 0} 1 ${position(end)} Z`;
}

export function AnalyticsChart({
  title,
  titleContent,
  headerContent,
  kind,
  points,
  valuePrefix = '',
}: AnalyticsChartProps) {
  const id = useId();
  const chartRef = useRef<HTMLElement>(null);
  const [chartWidth, setChartWidth] = useState(480);
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setChartWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(chart);
    return () => observer.disconnect();
  }, []);
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = Math.max(240, chartWidth);
  const height = Math.min(340, Math.max(180, Math.round(width * 0.42)));
  const left = width < 500 ? 44 : 60;
  const right = 16;
  const top = 12;
  const bottom = 35;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const labelStep = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotWidth / 70))));
  const x = (index: number) => left + (plotWidth * (index + 0.5)) / Math.max(1, points.length);
  const y = (value: number) => top + plotHeight * (1 - value / max);
  const total = points.reduce((sum, point) => sum + point.value, 0);
  return (
    <section ref={chartRef} className="q-surface q-chart" aria-labelledby={id}>
      {headerContent ? (
        <div id={id}>{headerContent}</div>
      ) : (
        <h3 id={id}>{titleContent ?? title}</h3>
      )}
      {kind === 'pie' ? (
        <div className="q-chart-pie">
          {total > 0 ? (
            <svg
              viewBox="0 0 200 200"
              role="img"
              aria-label={`${title}, pie chart. Values are listed below.`}
            >
              {points.map((point, index) => {
                const percent = (point.value / total) * 100;
                const offset =
                  (points.slice(0, index).reduce((sum, previous) => sum + previous.value, 0) /
                    total) *
                  100;
                return percent > 0 ? (
                  <path
                    key={point.label}
                    className={`q-chart-slice q-chart-slice-${index % 3}`}
                    d={pieSlicePath(offset, offset + percent)}
                  />
                ) : null;
              })}
            </svg>
          ) : (
            <div className="q-empty">No data available.</div>
          )}
          <ul className="q-chart-legend">
            {points.map((point, index) => (
              <li key={point.label}>
                <span className={`q-chart-swatch q-chart-slice-${index % 3}`} aria-hidden="true" />
                {point.label}{' '}
                <strong>
                  {valuePrefix}
                  {point.value}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      ) : points.length ? (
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
              {index % labelStep === 0 && (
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
                <td>
                  {valuePrefix}
                  {point.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
