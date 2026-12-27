export const renderListStart = (count: number) => (
  <div
    data-testid="list-start"
    className="pointer-events-none select-none whitespace-nowrap truncate text-[11px] font-semibold uppercase tracking-wider text-rail-subtle px-2 py-1.5 mb-1.5 border-b border-rail-border"
  >
    ▲ Start ({count})
  </div>
);

export const renderListEnd = () => (
  <div
    data-testid="list-end"
    className="pointer-events-none select-none whitespace-nowrap truncate text-[11px] font-semibold uppercase tracking-wider text-rail-subtle px-2 py-1.5 mt-1.5 border-t border-rail-border"
  >
    ▼ End
  </div>
);
