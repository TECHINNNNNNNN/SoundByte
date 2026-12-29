import { useState, type FormEvent, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { API_URL } from '../../config/api'
import { useAuth } from '../../context/AuthContext'
import { saveWish, wantsPro } from '../../utils/proWish/proWish'
import styles from './BookForm.module.css'
import hide from './hide.webp'
import show from './show.webp'

interface Props {
  title: string
  /** For people who choose a password here instead of typing their old one. */
  newPassword?: boolean
  firstProblem?: string
  /** Gives back what went wrong, or nothing if it worked. */
  send: (typed: FormData) => Promise<string | undefined>
  boxesAbove?: ReactNode
  children: ReactNode
}

// A page of the account book with an email, a password, the red seal that sends them, and the Google and GitHub stamps.
export default function BookForm({
  title,
  newPassword,
  firstProblem = '',
  send,
  boxesAbove,
  children,
}: Props) {
  const { user } = useAuth()
  const { search } = useLocation()
  const [problem, setProblem] = useState(firstProblem)
  const [sending, setSending] = useState(false)
  const [passwordShown, setPasswordShown] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending) return
    const typed = new FormData(event.currentTarget)
    setProblem('')
    setSending(true)

    const whatWentWrong = await send(typed)
    if (!whatWentWrong) return
    setProblem(whatWentWrong)
    setSending(false)
  }

  // They came back from the payment page, so they have an account by now.
  if (user && !sending && wantsPro(search)) return <Navigate to="/profile" replace />

  return (
    <>
      <h1 className="sr-only">{title}</h1>

      <form onSubmit={submit}>
        {boxesAbove}
        <label className={styles.email}>
          <span className="sr-only">Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className={styles.password}>
          <span className="sr-only">{newPassword ? 'Password, at least 8 characters' : 'Password'}</span>
          <input
            name="password"
            type={passwordShown ? 'text' : 'password'}
            autoComplete={newPassword ? 'new-password' : 'current-password'}
            required
            minLength={newPassword ? 8 : undefined}
          />
        </label>
        <button
          type="button"
          className={styles.show}
          aria-label={passwordShown ? 'Hide password' : 'Show password'}
          onClick={() => setPasswordShown(!passwordShown)}
        >
          <img src={passwordShown ? hide : show} alt="" />
        </button>

        <button className={`${styles.seal} ${sending ? styles.sending : ''}`} aria-disabled={sending}>
          <span className="sr-only">{sending ? 'One moment' : title}</span>
        </button>
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      </form>

      <a
        className={styles.google}
        href={`${API_URL}/auth/google`}
        onClick={() => saveWish(search)}
        aria-label="Continue with Google"
      />
      <a
        className={styles.github}
        href={`${API_URL}/auth/github`}
        onClick={() => saveWish(search)}
        aria-label="Continue with GitHub"
      />
      {children}
    </>
  )
}
