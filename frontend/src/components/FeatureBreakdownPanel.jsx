// frontend/src/components/FeatureBreakdownPanel.jsx
import React from "react";

function BarList({ title, subtitle, items = [], accentClass = "bg-indigo-500" }) {
  const maxVal = items.length > 0 ? Math.max(...items.map((i) => i.count)) : 1;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="text-xs text-slate-400">{subtitle}</p>

      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-400">
            No distribution data available for this dataset.
          </div>
        ) : (
          items.map(({ label, count }) => {
            const pct = maxVal > 0 ? Math.max(4, Math.round((count / maxVal) * 100)) : 0;
            return (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-slate-200">{label}</span>
                  <span className="ml-2 shrink-0 text-slate-400">
                    {Number(count).toLocaleString()}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${accentClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function FeatureBreakdownPanel({ analysis }) {
  if (!analysis) return null;

  const eventItems = Object.entries(analysis.eventTypeDistribution || {})
    .map(([label, count]) => ({ label, count: Number(count) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const deviceItems = Object.entries(analysis.deviceDistribution || {})
    .map(([label, count]) => ({ label, count: Number(count) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const countryItems = (analysis.topCountries || [])
    .map((c) => ({ label: c.country || "unknown", count: Number(c.count) || 0 }))
    .slice(0, 6);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3 text-slate-100">
      <BarList
        title="Event & Feature Activity"
        subtitle="Top events/features by volume"
        items={eventItems}
        accentClass="bg-emerald-400"
      />
      <BarList
        title="Device Breakdown"
        subtitle="Events split across platforms/devices"
        items={deviceItems}
        accentClass="bg-indigo-400"
      />
      <BarList
        title="Top Regions"
        subtitle="Highest event counts by country"
        items={countryItems}
        accentClass="bg-amber-400"
      />
    </div>
  );
}