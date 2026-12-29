import { money } from '../utils/explorer'

export default function SalaryInput({ gross, onChange }) {
  return <div className="salary">
    <strong>Monthly gross salary</strong>
    <div className="segments" role="group" aria-label="Monthly gross salary">
      {[2000, 3500, 5000].map(value =>
        <button key={value} aria-pressed={gross === value} onClick={() => onChange(value)}>{money(value)}</button>
      )}
    </div>
  </div>
}