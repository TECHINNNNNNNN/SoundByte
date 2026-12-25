import { LANGUAGES, MOODS, HOSTS, type Language, type Mood, type Hosts } from '../utils/showStyles/showStyles'

interface ShowStyle {
  language: Language
  mood: Mood
  hosts: Hosts
}

interface FieldProps {
  id: string
  label: string
  options: Record<string, { name: string; hint: string }>
  value: string
  blocked?: string // An option that can't be picked right now
  onChange: (value: string) => void
}

function Field({ id, label, options, value, blocked, onChange }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
      <select
        id={id}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all duration-200 bg-white/50 backdrop-blur-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {Object.entries(options).map(([key, { name }]) => (
          <option key={key} value={key} disabled={key === blocked}>
            {key === blocked ? `${name} (Thai only)` : name}
          </option>
        ))}
      </select>
      {options[value].hint && <p className="mt-1 text-sm text-gray-500">{options[value].hint}</p>}
    </div>
  )
}

// The language, mood and hosts of a show. The street hosts only speak Thai, so
// switching to English also switches back to the classic ones.
export default function ShowStyleFields({ language, mood, hosts, onChange }: ShowStyle & { onChange: (change: Partial<ShowStyle>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field
        id="language" label="Language" options={LANGUAGES} value={language}
        onChange={(value) => onChange(value === 'english' ? { language: 'english', hosts: 'classic' } : { language: value as Language })}
      />
      <Field
        id="mood" label="Mood" options={MOODS} value={mood}
        onChange={(value) => onChange({ mood: value as Mood })}
      />
      <Field
        id="hosts" label="Hosts" options={HOSTS} value={hosts} blocked={language === 'english' ? 'street' : undefined}
        onChange={(value) => onChange({ hosts: value as Hosts })}
      />
    </div>
  )
}
