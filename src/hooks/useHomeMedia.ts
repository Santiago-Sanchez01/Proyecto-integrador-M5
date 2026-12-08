import { useLocation } from 'react-router-dom'
import { homeMediaFiles, homeMediaRelease } from '../constants/home-media'
import type { HomeMediaName, HomeMediaSources } from '../constants/home-media'

const localEditorial = import.meta.env.DEV
  ? import.meta.glob<string[]>('/homepage-media.local/editorial-ready.json', {
      eager: true,
      import: 'default',
    })
  : {}
const localEditorialNames = new Set(Object.values(localEditorial).flat())

export function useHomeMedia() {
  const { search } = useLocation()
  const preview = import.meta.env.DEV && new URLSearchParams(search).has('preview-home-media')

  return (name: HomeMediaName): HomeMediaSources | undefined => {
    if (
      import.meta.env.DEV &&
      preview &&
      (name.startsWith('hero-') || name.startsWith('category-') || localEditorialNames.has(name))
    ) {
      const base = '/homepage-media.local/' + name
      return { desktop: base + '.webp', mobile: base + '-mobile.webp' }
    }
    if (!homeMediaRelease.assets.includes(name)) return undefined
    const base = import.meta.env.BASE_URL + 'images/home/'
    const { desktop, mobile } = homeMediaFiles(name)
    return { desktop: base + desktop, mobile: base + mobile }
  }
}
