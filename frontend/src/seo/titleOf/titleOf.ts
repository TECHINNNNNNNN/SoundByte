import { pages } from '../pages/pages.ts'

// What the browser tab says. Everything behind the login is just called Patongko.
export const titleOf = (pathname: string) =>
  pages.find(({ path }) => path === (pathname.replace(/\/+$/, '') || '/'))?.title ?? 'Patongko'
