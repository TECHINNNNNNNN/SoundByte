import { Link, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { useEnter } from '../../hooks/useEnter/useEnter'
import BookForm from '../BookForm/BookForm'
import styles from './LogIn.module.css'

export default function LogIn() {
  const { login } = useAuth()
  const enter = useEnter()
  const { search, state } = useLocation()

  const logIn = async (typed: FormData) => {
    const result = await login(String(typed.get('email')), String(typed.get('password')))
    if (!result.success) return result.error || "We couldn't log you in. Please try again."

    toast.success('Welcome back! 🎉')
    // the whole address, because the links in our emails carry a token after the #
    await enter(search, state?.from)
  }

  return (
    <BookForm
      title="Log in"
      // a Google or GitHub login that didn't work brings its reason along
      firstProblem={state?.problem}
      send={logIn}
    >
      <Link className={styles.forgot} to="/forgot-password" aria-label="Forgot password?" />
      <Link
        className={styles.signUp}
        to={`/register${search}`}
        state={{ keepPlace: true }}
        aria-label="New here? Sign up"
      />
    </BookForm>
  )
}
