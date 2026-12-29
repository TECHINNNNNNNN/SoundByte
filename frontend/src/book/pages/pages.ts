import logIn from '../LogIn/book.webp'
import logInSquare from '../LogIn/book-square.webp'
import logInTall from '../LogIn/book-tall.webp'
import signUp from '../SignUp/book.webp'
import signUpSquare from '../SignUp/book-square.webp'
import signUpTall from '../SignUp/book-tall.webp'

// The pages of the account book, in the order they are in it.
export const PAGES = [
  {
    path: '/login',
    photo: logIn,
    squarePhoto: logInSquare,
    tallPhoto: logInTall,
    alt: 'An old cat looks at you over her gold glasses. On top of a page in her book she wrote: you again.',
  },
  {
    path: '/register',
    photo: signUp,
    squarePhoto: signUpSquare,
    tallPhoto: signUpTall,
    alt: "An old cat with gold glasses and a jade bangle looks up from the shop's account book.",
  },
]
