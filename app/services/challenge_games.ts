export const challengeGameNames = {
  word_scramble: 'Word Scramble Duel',
  riddle_duel: "The Sphinx's Trial",
} as const

export type ChallengeGameType = keyof typeof challengeGameNames

const roundsPerChallenge = 5

type VocabularyGameEntry = {
  id: number
  term: string
  teacherDefinition: string | null
  exampleSentence?: string | null
}

const riddleBank = [
  { id: 'footsteps', prompt: 'The more steps you take, the more of me you leave behind. What am I?', answer: 'footsteps', acceptedAnswers: ['footsteps', 'footprints'] },
  { id: 'keyboard', prompt: 'I have keys but no locks, space but no room, and an Enter key but no door. What am I?', answer: 'keyboard', acceptedAnswers: ['keyboard'] },
  { id: 'short', prompt: 'What word becomes shorter when you add two letters to it?', answer: 'short', acceptedAnswers: ['short'] },
  { id: 'joke', prompt: 'I can be cracked, made, told, and played. What am I?', answer: 'joke', acceptedAnswers: ['joke'] },
  { id: 'towel', prompt: 'What gets wetter the more it dries?', answer: 'towel', acceptedAnswers: ['towel'] },
  { id: 'echo', prompt: 'I speak without a mouth and hear without ears. I come alive when you call. What am I?', answer: 'echo', acceptedAnswers: ['echo'] },
  { id: 'shadow', prompt: 'I follow you in the sunshine but disappear in the dark. What am I?', answer: 'shadow', acceptedAnswers: ['shadow'] },
  { id: 'clock', prompt: 'I have a face and two hands, but no arms or legs. What am I?', answer: 'clock', acceptedAnswers: ['clock'] },
  { id: 'comb', prompt: 'I have many teeth but cannot bite. What am I?', answer: 'comb', acceptedAnswers: ['comb'] },
  { id: 'river', prompt: 'I have a bed but never sleep, and I run but have no legs. What am I?', answer: 'river', acceptedAnswers: ['river'] },
  { id: 'candle', prompt: 'I am tall when I am young and short when I am old. What am I?', answer: 'candle', acceptedAnswers: ['candle'] },
  { id: 'map', prompt: 'I show cities and roads, but I have no buildings or cars. What am I?', answer: 'map', acceptedAnswers: ['map'] },
  { id: 'egg', prompt: 'What has to be broken before you can use it?', answer: 'egg', acceptedAnswers: ['egg', 'an egg'] },
  { id: 'bottle', prompt: 'I have a neck but no head, and I can hold a drink. What am I?', answer: 'bottle', acceptedAnswers: ['bottle'] },
  { id: 'piano', prompt: 'I have many keys but cannot open a single door. What am I?', answer: 'piano', acceptedAnswers: ['piano'] },
  { id: 'envelope', prompt: 'I have a mouth but never speak, and I carry a letter. What am I?', answer: 'envelope', acceptedAnswers: ['envelope'] },
  { id: 'rain', prompt: 'I fall from the sky but never get hurt. What am I?', answer: 'rain', acceptedAnswers: ['rain'] },
  { id: 'book', prompt: 'I have a spine and pages but no bones. What am I?', answer: 'book', acceptedAnswers: ['book'] },
  { id: 'needle', prompt: 'I have an eye but cannot see, and I help mend clothes. What am I?', answer: 'needle', acceptedAnswers: ['needle'] },
  { id: 'fire', prompt: 'I need air to live, but water makes me disappear. What am I?', answer: 'fire', acceptedAnswers: ['fire'] },
]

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
  if (gameType === 'riddle_duel') {
    const rounds = shuffle(riddleBank)
      .sort((first, second) => {
        const firstUsage = usage.get(`riddle:${first.id}`) ?? usage.get(first.id) ?? { count: 0, lastUsedAt: 0 }
        const secondUsage = usage.get(`riddle:${second.id}`) ?? usage.get(second.id) ?? { count: 0, lastUsedAt: 0 }
        return firstUsage.count - secondUsage.count || firstUsage.lastUsedAt - secondUsage.lastUsedAt
      })
      .slice(0, roundsPerChallenge)
      .map((round) => ({ ...round, id: `riddle:${round.id}` }))

    return rounds.length === roundsPerChallenge ? { rounds } : null
  }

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

    return shared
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
