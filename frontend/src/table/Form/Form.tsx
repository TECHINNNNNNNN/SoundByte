import type { InputHTMLAttributes, ReactNode } from 'react'
import Hand from '../Hand/Hand'
import pens from '../Hand/Hand.module.css'
import styles from './Form.module.css'

// The parts of a form on a paper

type TextBoxProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hideLabel?: boolean }

// A line to write on
export function TextBox({ label, hideLabel, ...box }: TextBoxProps) {
  return (
    <label className={styles.field}>
      <span className={hideLabel ? 'sr-only' : `${styles.label} ${pens.pen}`}>{label}</span>
      <input type="text" required className={`${styles.box} ${pens.pen}`} {...box} />
    </label>
  )
}

interface TimeBoxProps {
  label: string
  /** Like "09:00". */
  defaultValue: string
  timeZone: string
}

// A time to pick, and whose clock it's on
export function TimeBox({ label, defaultValue, timeZone }: TimeBoxProps) {
  const city = timeZone.split('/').pop()!.replaceAll('_', ' ')
  return (
    <label className={`${styles.field} ${styles.choice}`}>
      <span className={`${styles.label} ${pens.pen}`}>{label}</span>
      <span className={styles.options}>
        <input
          type="time"
          name="time"
          required
          defaultValue={defaultValue}
          className={`${styles.box} ${styles.time} ${pens.pen}`}
        />
        <span className={pens.pencil}>{city} time</span>
      </span>
    </label>
  )
}

interface ChoiceProps<Key extends string> {
  label: string
  name: string
  options: Record<Key, { name: string }>
  picked: Key
  onPick: (key: Key) => void
  /** A line under it, like what a style sounds like. */
  hint?: ReactNode
}

// Boxes to tick, and only one of them at a time
export function Choice<Key extends string>({ label, name, options, picked, onPick, hint }: ChoiceProps<Key>) {
  return (
    <div role="radiogroup" aria-label={label} className={`${styles.field} ${styles.choice}`}>
      <span className={`${styles.label} ${pens.pen}`} aria-hidden="true">
        {label}
      </span>
      <div className={styles.options}>
        {(Object.keys(options) as Key[]).map((key) => (
          <label key={key} className={styles.option}>
            <input
              type="radio"
              name={name}
              value={key}
              className={`${styles.tick} ${pens.pen}`}
              checked={picked === key}
              onChange={() => onPick(key)}
            />
            <span className={pens.pencil}>{options[key].name}</span>
          </label>
        ))}
      </div>
      {hint && <div className={`${styles.hint} ${pens.pencil}`}>{hint}</div>}
    </div>
  )
}

interface SendProps {
  children: string
  isBusy: boolean
  /** For a button that isn't in a form. */
  onClick?: () => void
}

// The red one: the main thing to press on a paper
export function Send({ children, isBusy, onClick }: SendProps) {
  return (
    <button
      type={onClick ? 'button' : 'submit'}
      className={`${styles.send} ${pens.circled} ${pens.red} ${pens.pen}`}
      disabled={isBusy}
      onClick={onClick}
    >
      <Hand>{children}</Hand>
    </button>
  )
}
