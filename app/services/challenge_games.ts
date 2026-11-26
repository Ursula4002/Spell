export const challengeGameNames = {
  word_scramble: 'Word Scramble Duel',
  riddle_duel: 'Riddle Duel',
} as const

export type ChallengeGameType = keyof typeof challengeGameNames

const roundsPerChallenge = 5

type VocabularyGameEntry = {
  id: number
  term: string
  teacherDefinition: string | null
  exampleSentence?: string | null
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]/g, '')
}

function shuffle<T>(items: T[]) {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const target = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]]
  }
  return shuffled
}

function identifyRound(round: { id?: string }) {
  return round.id
}

export function getPlayedContentIds(snapshots: string[]) {
  const playedIds = new Set<string>()

  for (const snapshot of snapshots) {
    try {
      const parsed = JSON.parse(snapshot) as { rounds?: Array<{ id?: string; answer?: string }> }
      for (const round of parsed.rounds ?? []) {
        const id = identifyRound(round)
        if (id) playedIds.add(id)
      }
    } catch {
      // Ignore malformed or legacy data without stable round IDs.
    }
  }

  return playedIds
}

function scrambleTerm(term: string) {
  return term.replace(/[a-z0-9]+/gi, (word) => {
    if (word.length < 2) return word

    const scrambled = shuffle(Array.from(word))
    const result = scrambled.join('')
    return result.toLocaleLowerCase('en-US') === word.toLocaleLowerCase('en-US')
      ? `${result.slice(1)}${result[0]}`
      : result
  })
}

export function createChallengeSnapshot(
  gameType: ChallengeGameType,
  vocabularyEntries: VocabularyGameEntry[],
  usage = new Map<string, { count: number; lastUsedAt: number }>()
) {
  const distinctEntries = Array.from(
    new Map(vocabularyEntries.map((entry) => [entry.id, entry])).values()
  )
  const availableEntries = shuffle(distinctEntries).sort((first, second) => {
    const firstUsage = usage.get(`vocabulary:${first.id}`) ?? { count: 0, lastUsedAt: 0 }
    const secondUsage = usage.get(`vocabulary:${second.id}`) ?? { count: 0, lastUsedAt: 0 }
    return firstUsage.count - secondUsage.count || firstUsage.lastUsedAt - secondUsage.lastUsedAt
  })
  const selectedEntries = availableEntries.slice(0, roundsPerChallenge)
  while (selectedEntries.length < roundsPerChallenge && availableEntries.length) {
    selectedEntries.push(availableEntries[selectedEntries.length % availableEntries.length])
  }
  const rounds = selectedEntries.map((entry) => {
    const answer = entry.term.trim()
    const shared = {
      id: `vocabulary:${entry.id}`,
      answer,
      acceptedAnswers: [answer],
      definition: entry.teacherDefinition,
      example: entry.exampleSentence ?? null,
    }

    if (gameType === 'word_scramble') {
      return {
        ...shared,
        scramble: scrambleTerm(answer),
        clue: entry.teacherDefinition,
      }
    }

    return {
      ...shared,
      prompt: `Which word or expression matches this meaning? ${entry.teacherDefinition}`,
    }
  })

  if (rounds.length !== roundsPerChallenge) return null

  return { rounds }
}

export function getPublicChallengeRounds(gameType: ChallengeGameType, snapshot: string) {
  const challenge = JSON.parse(snapshot) as NonNullable<ReturnType<typeof createChallengeSnapshot>> | null
  if (!challenge) return []

  return challenge.rounds.map((round) =>
    gameType === 'word_scramble'
      ? { scramble: 'scramble' in round ? round.scramble : undefined, clue: 'clue' in round ? round.clue : undefined }
      : { prompt: 'prompt' in round ? round.prompt : undefined }
  )
}

export function scoreChallenge(snapshot: string, answers: string[]) {
  const challenge = JSON.parse(snapshot) as NonNullable<ReturnType<typeof createChallengeSnapshot>>

  return challenge.rounds.reduce((score, round, index) => {
    const submittedAnswer = normalize(answers[index] || '')
    const accepted = round.acceptedAnswers.map(normalize)
    return score + Number(accepted.includes(submittedAnswer))
  }, 0)
}
