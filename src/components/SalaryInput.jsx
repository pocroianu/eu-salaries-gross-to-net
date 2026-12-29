import { NumberSliderInput, Tooltip } from '@pocroianu/blood-ui/preact'
import { presets } from '../utils/explorer'

export default function SalaryInput({ gross, onChange }) {
  // Removing the grouping separator on focus resets the native selection.
  function selectDraft({ target }) {
    if (target.inputMode === 'decimal') queueMicrotask(() => target.select())
  }

  return <div onFocus={selectDraft}>
    <NumberSliderInput label="Monthly gross salary" prefix="€" locale="en-IE"
      value={gross} onChange={onChange} presets={presets} min={presets[0]} max={presets.at(-1)}
      hint={<>{presets.includes(gross) ? '2025 data' : 'Estimate'} <Tooltip label="How pay is estimated">
        Presets use the original figures. Other amounts use a straight line between the two nearest salaries.
      </Tooltip></>} />
  </div>
}
