import { Link, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useEnter } from '../../hooks/useEnter/useEnter'
import BookForm from '../BookForm/BookForm'
import styles from './SignUp.module.css'

export default function SignUp() {
  const { register } = useAuth()
  const enter = useEnter()
  const { search } = useLocation()

  const signUp = async (typed: FormData) => {
    const result = await register(String(typed.get('name')), String(typed.get('email')), String(typed.get('password')))
    if (!result.success) return result.error || "That didn't work. Please try again."

    toast.success('Welcome to SoundByte! 🎉 We sent you a link to confirm your email.')
    await enter(search)
  }

  return (
    <BookForm
      title="Sign up"
      newPassword
      send={signUp}
      boxesAbove={
        <label className={styles.name}>
          <span className="sr-only">Name</span>
          <input name="name" autoComplete="name" required maxLength={50} />
        </label>
      }
    >
      <Link
        className={styles.logIn}
        to={`/login${search}`}
        state={{ keepPlace: true }}
        aria-label="Already in the book? Log in"
      />
    </BookForm>
  )
}
