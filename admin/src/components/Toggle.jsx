export default function Toggle({ checked, onChange, disabled = false, label, title }) {
  return (
    <label className={`toggle ${checked ? 'on' : ''} ${disabled ? 'disabled' : ''}`} title={title}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.checked)}
      />
      <span className="track">
        <span className="thumb" />
      </span>
      {label && <span className="toggle-label">{label}</span>}
    </label>
  );
}
