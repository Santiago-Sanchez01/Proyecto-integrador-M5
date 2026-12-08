const mediaDirectories = {
  'hero-multiverse': 'heroes',
  'hero-dc': 'heroes',
  'hero-marvel': 'heroes',
  'hero-manga': 'heroes',
  'category-comics': 'categories',
  'category-collectibles': 'categories',
  'category-merchandising': 'categories',
  'universe-dc': 'universes',
  'universe-marvel': 'universes',
  'universe-demon-slayer': 'universes',
  'collection-optimus-prime': 'collections',
  'collection-star-wars': 'collections',
} as const

export type HomeMediaName = keyof typeof mediaDirectories
export type HomeMediaSources = { desktop: string; mobile: string }

// The student's publication decision and third-party rights are separate records.
export const homeMediaRelease: {
  studentPublicationApproval: string
  thirdPartyRights: 'unverified' | 'verified'
  assets: readonly HomeMediaName[]
} = {
  studentPublicationApproval: '2026-12-08',
  thirdPartyRights: 'unverified',
  assets: [
    'hero-multiverse',
    'hero-dc',
    'hero-marvel',
    'hero-manga',
    'category-comics',
    'category-collectibles',
    'category-merchandising',
    'universe-dc',
    'universe-marvel',
    'universe-demon-slayer',
    'collection-optimus-prime',
    'collection-star-wars',
  ],
}

export function homeMediaFiles(name: HomeMediaName): HomeMediaSources {
  const base = `${mediaDirectories[name]}/${name}`
  return { desktop: base + '.webp', mobile: base + '-mobile.webp' }
}
