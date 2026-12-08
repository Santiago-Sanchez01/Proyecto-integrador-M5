import { useState } from 'react'
import type { HomeMediaName, HomeMediaSources } from '../../constants/home-media'

interface MediaProps {
  name: HomeMediaName
  sources?: HomeMediaSources
  priority?: boolean
  lazy?: boolean
}

function MediaPicture({
  name,
  sources,
  priority = false,
  lazy = false,
}: MediaProps & { sources: HomeMediaSources }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (failed) return null
  return (
    <picture className={'home-media home-media--' + name} data-loaded={loaded || undefined}>
      <source media="(max-width: 767px)" srcSet={sources.mobile} />
      <img
        src={sources.desktop}
        alt=""
        loading={lazy ? 'lazy' : 'eager'}
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </picture>
  )
}

export function HomeMedia({ sources, ...props }: MediaProps) {
  return sources ? <MediaPicture key={sources.desktop} sources={sources} {...props} /> : null
}
