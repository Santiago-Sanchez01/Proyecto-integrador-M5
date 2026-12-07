import { Select } from '../ui/Controls'

export default function ProductQuantity({
  quantity,
  remaining,
  onChange,
}: {
  quantity: number
  remaining: number
  onChange: (quantity: number) => void
}) {
  return (
    remaining > 0 && (
      <div className="max-w-40">
        <Select
          label="Cantidad"
          value={quantity}
          onChange={(event) => onChange(Number(event.target.value))}
        >
          {Array.from({ length: remaining }, (_, index) => (
            <option key={index} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </Select>
      </div>
    )
  )
}
