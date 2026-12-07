import { useEffect, useId, useRef, useState } from 'react'
import {
  ARGENTINA_PROVINCES,
  SHIPPING_METHOD_LABELS,
  SHIPPING_METHODS,
} from '../../constants/checkout'
import type { ShippingDetails } from '../../types'
import { Button, Input, Select } from '../../components/ui/Controls'
import { FREE_SHIPPING_MINIMUM, SHIPPING_RATES } from '../../utils/checkout.utils'
import { formatPrice } from '../../utils/money.utils'
import { parseShipping } from '../../utils/checkout-validation'

const fields = [
  ['recipientName', 'Nombre y apellido', 120],
  ['phone', 'Teléfono', 35],
  ['street', 'Calle', 140],
  ['streetNumber', 'Número', 30],
  ['apartment', 'Departamento (opcional)', 50],
  ['city', 'Localidad', 100],
  ['postalCode', 'Código postal', 12],
  ['additionalInfo', 'Información adicional (opcional)', 350],
] as const

const autofill: Partial<Record<(typeof fields)[number][0], string>> = {
  recipientName: 'shipping name',
  phone: 'shipping tel',
  apartment: 'shipping address-line2',
  city: 'shipping address-level2',
  postalCode: 'shipping postal-code',
}

export default function ShippingForm({
  shipping,
  name,
  onValid,
}: {
  shipping?: ShippingDetails
  name: string
  onValid: (value: ShippingDetails) => void
}) {
  const [invalid, setInvalid] = useState(false)
  const errorId = useId()
  const errorSummary = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (invalid) errorSummary.current?.focus()
  }, [invalid])
  return (
    <form
      className="space-y-4"
      aria-describedby={invalid ? errorId : undefined}
      onChange={() => {
        if (invalid) setInvalid(false)
      }}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const address = Object.fromEntries(data)
        delete address.method
        for (const optional of ['apartment', 'additionalInfo']) {
          const value = address[optional]
          if (typeof value === 'string' && !value.trim()) delete address[optional]
        }
        const value = parseShipping({
          address: { ...address, country: 'AR' },
          method: data.get('method'),
        })
        if (!value) {
          setInvalid(true)
          return
        }
        onValid(value)
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, max]) => (
          <Input
            key={key}
            name={key}
            label={label}
            maxLength={max}
            type={key === 'phone' ? 'tel' : 'text'}
            autoComplete={autofill[key]}
            defaultValue={shipping?.address[key] ?? (key === 'recipientName' ? name : '')}
            required={key !== 'apartment' && key !== 'additionalInfo'}
          />
        ))}
        <Select
          name="province"
          autoComplete="shipping address-level1"
          label="Provincia"
          defaultValue={shipping?.address.province ?? ''}
          required
        >
          <option value="">Seleccioná una provincia</option>
          {ARGENTINA_PROVINCES.map((province) => (
            <option key={province}>{province}</option>
          ))}
        </Select>
        <Input label="País" value="Argentina" readOnly />
      </div>
      <Select name="method" label="Método de envío" defaultValue={shipping?.method ?? 'standard'}>
        {Object.values(SHIPPING_METHODS).map((method) => (
          <option value={method} key={method}>
            {SHIPPING_METHOD_LABELS[method]} · {formatPrice(SHIPPING_RATES[method])}
          </option>
        ))}
      </Select>
      <p className="text-sm text-vault-secondary">
        Tarifas simuladas. Envío estándar gratis desde {formatPrice(FREE_SHIPPING_MINIMUM)}.
      </p>
      {invalid && (
        <p id={errorId} ref={errorSummary} tabIndex={-1} role="alert">
          Revisá los datos obligatorios, el teléfono y el código postal.
        </p>
      )}
      <Button type="submit">Continuar al pago</Button>
    </form>
  )
}
