export const avatarEmojis = [
  '🦊',
  '🐼',
  '🐸',
  '🐙',
  '🦄',
  '🐯',
  '🐨',
  '🐷',
  '🐵',
  '🐧',
  '🦁',
  '🐰',
  '🐳',
  '🦖',
  '🐝',
  '🍕',
] as const

const avatarBackgrounds = [
  '#f4c95d',
  '#f2a488',
  '#9dcdb0',
  '#8fbfe0',
  '#c3a6e8',
  '#f0a6c0',
  '#b7d486',
  '#f0cf9a',
]

export function avatarBackground(name: string): string {
  let hash = 0

  for (const character of name) {
    hash = (hash * 31 + character.charCodeAt(0)) % 997
  }

  return avatarBackgrounds[hash % avatarBackgrounds.length] ?? avatarBackgrounds[0]
}

export function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return '?'
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase()
}

const nicknameAdjectives = [
  'Kucing',
  'Bebek',
  'Gurita',
  'Panda',
  'Rubah',
  'Katak',
  'Monyet',
  'Koala',
  'Singa',
  'Pinguin',
]

const nicknameTraits = [
  'Ngantuk',
  'Misterius',
  'Ceria',
  'Pemalu',
  'Lapar',
  'Kreatif',
  'Heboh',
  'Santai',
  'Pemberani',
  'Cuek',
]

export function randomNickname(): string {
  const adjective = nicknameAdjectives[Math.floor(Math.random() * nicknameAdjectives.length)]
  const trait = nicknameTraits[Math.floor(Math.random() * nicknameTraits.length)]

  return `${adjective} ${trait}`
}

export function randomAvatar(): string {
  return avatarEmojis[Math.floor(Math.random() * avatarEmojis.length)] ?? avatarEmojis[0]
}
