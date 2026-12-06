interface ChapterRangeInputsProps {
  from: number;
  to: number;
  max?: number;
  compact?: boolean;
  onChangeFrom: (next: number) => void;
  onChangeTo: (next: number) => void;
}

export function ChapterRangeInputs({
  from,
  to,
  max,
  compact = false,
  onChangeFrom,
  onChangeTo,
}: ChapterRangeInputsProps) {
  const count = Math.max(1, to - from + 1);

  return (
    <div className={`chapter-range-inputs${compact ? ' is-compact' : ''}`}>
      <label className="chapter-range-field muted">
        <span className="chapter-range-label">From #</span>
        <input
          className="input chapter-range-input"
          type="number"
          inputMode="numeric"
          min={1}
          max={max !== undefined ? Math.max(1, max) : undefined}
          value={from}
          onChange={(e) => {
            const next = Math.max(1, Number(e.target.value) || 1);
            onChangeFrom(next);
            if (to < next) onChangeTo(next);
          }}
        />
      </label>
      <label className="chapter-range-field muted">
        <span className="chapter-range-label">To #</span>
        <input
          className="input chapter-range-input"
          type="number"
          inputMode="numeric"
          min={from}
          max={max !== undefined ? Math.max(from, max) : undefined}
          value={to}
          onChange={(e) => onChangeTo(Math.max(1, Number(e.target.value) || 1))}
        />
      </label>
      <span className="chapter-range-count muted">
        ({count} {compact ? 'ch' : 'chapters'})
      </span>
    </div>
  );
}
