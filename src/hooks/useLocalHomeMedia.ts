import { useLocation } from 'react-router-dom'

export function useLocalHomeMedia() {
  const { search } = useLocation()
  return import.meta.env.DEV && new URLSearchParams(search).has('preview-home-media')
}
