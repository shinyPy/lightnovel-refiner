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
  const inputStyle = compact
    ? { width: 68, padding: '4px 7px', fontSize: 12.5 }
    : { width: 84, padding: '6px 8px' };
  const labelStyle = compact
    ? { gap: 4, fontSize: 12.5 }
    : { gap: 6, fontSize: 13 };

  return (
    <>
      <label className="row muted" style={labelStyle}>
        <span>From #</span>
        <input
          className="input"
          type="number"
          min={1}
          max={max !== undefined ? Math.max(1, max) : undefined}
          value={from}
          onChange={(e) => {
            const next = Math.max(1, Number(e.target.value) || 1);
            onChangeFrom(next);
            if (to < next) onChangeTo(next);
          }}
          style={inputStyle}
        />
      </label>
      <label className="row muted" style={labelStyle}>
        <span>To #</span>
        <input
          className="input"
          type="number"
          min={from}
          max={max !== undefined ? Math.max(from, max) : undefined}
          value={to}
          onChange={(e) => onChangeTo(Math.max(1, Number(e.target.value) || 1))}
          style={inputStyle}
        />
      </label>
      <span className="muted" style={{ fontSize: compact ? 12 : 12.5 }}>
        ({count} {compact ? 'ch' : 'chapters'})
      </span>
    </>
  );
}
