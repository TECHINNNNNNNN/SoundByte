import type { AxiosError } from '../../services/api'

// What the server says went wrong, or something general when it didn't say anything
export function serverMessage(error: unknown) {
  const said = (error as AxiosError).response?.data
  return said?.error || said?.message || "That didn't work. Please try again."
}
