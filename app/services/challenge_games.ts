export const challengeGameNames = {
  word_scramble: 'Word Scramble Duel',
  riddle_duel: 'Riddle Duel',
} as const

export type ChallengeGameType = keyof typeof challengeGameNames

type WordScrambleRound = {
  id: string
  scramble: string
  clue: string
  answer: string
  acceptedAnswers: string[]
}
type RiddleRound = {
  id: string
  prompt: string
  answer: string
  acceptedAnswers: string[]
}

type ChallengeRound = WordScrambleRound | RiddleRound

const roundsPerChallenge = 5

/**
 * Curated, code-owned content for the first game MVP. Stable IDs let the game
 * avoid recently used rounds without introducing a database table yet.
 */
const gameBanks: Record<ChallengeGameType, ChallengeRound[]> = {
  word_scramble: [
    { id: 'serendipity', scramble: 'peridysenit', clue: 'Finding something valuable or delightful without looking for it.', answer: 'serendipity', acceptedAnswers: ['serendipity'] },
    { id: 'reluctant', scramble: 'tuncrelat', clue: 'Unwilling or hesitant to do something.', answer: 'reluctant', acceptedAnswers: ['reluctant'] },
    { id: 'subtle', scramble: 'bteslu', clue: 'Not immediately obvious or easy to notice.', answer: 'subtle', acceptedAnswers: ['subtle'] },
    { id: 'meticulous', scramble: 'cutiouselm', clue: 'Extremely careful about details.', answer: 'meticulous', acceptedAnswers: ['meticulous'] },
    { id: 'considerate', scramble: 'ateconsider', clue: 'Thoughtful about other people’s needs and feelings.', answer: 'considerate', acceptedAnswers: ['considerate'] },
    { id: 'wander', scramble: 'nawder', clue: 'To walk around without a fixed destination.', answer: 'wander', acceptedAnswers: ['wander'] },
    { id: 'genuine', scramble: 'neugnie', clue: 'Real, sincere, and not pretending.', answer: 'genuine', acceptedAnswers: ['genuine'] },
    { id: 'curious', scramble: 'siruocu', clue: 'Eager to know or learn something.', answer: 'curious', acceptedAnswers: ['curious'] },
    { id: 'thoughtful', scramble: 'fughlthtou', clue: 'Showing care for other people’s feelings.', answer: 'thoughtful', acceptedAnswers: ['thoughtful'] },
    { id: 'confident', scramble: 'finedcont', clue: 'Feeling sure about your abilities or decisions.', answer: 'confident', acceptedAnswers: ['confident'] },
    { id: 'patient', scramble: 'tientpa', clue: 'Able to wait calmly without becoming annoyed.', answer: 'patient', acceptedAnswers: ['patient'] },
    { id: 'brilliant', scramble: 'tillanbri', clue: 'Exceptionally clever or impressive.', answer: 'brilliant', acceptedAnswers: ['brilliant'] },
    { id: 'whisper', scramble: 'pihswer', clue: 'To speak very quietly.', answer: 'whisper', acceptedAnswers: ['whisper'] },
    { id: 'discover', scramble: 'verdisco', clue: 'To find something for the first time.', answer: 'discover', acceptedAnswers: ['discover'] },
    { id: 'generous', scramble: 'suroegen', clue: 'Willing to give or share more than expected.', answer: 'generous', acceptedAnswers: ['generous'] },
    { id: 'hesitate', scramble: 'tatehesi', clue: 'To pause before doing or saying something.', answer: 'hesitate', acceptedAnswers: ['hesitate'] },
    { id: 'ordinary', scramble: 'naryordi', clue: 'Not special or different; usual.', answer: 'ordinary', acceptedAnswers: ['ordinary'] },
    { id: 'solution', scramble: 'noitulos', clue: 'An answer to a problem.', answer: 'solution', acceptedAnswers: ['solution'] },
    { id: 'journey', scramble: 'neyjour', clue: 'The act of travelling from one place to another.', answer: 'journey', acceptedAnswers: ['journey'] },
    { id: 'valuable', scramble: 'ablevalu', clue: 'Worth a lot, or very useful and important.', answer: 'valuable', acceptedAnswers: ['valuable'] },
  ],
  riddle_duel: [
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
  ],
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

function identifyRound(gameType: ChallengeGameType, round: { id?: string; answer?: string }) {
  if (round.id) return round.id
  const answer = round.answer ? normalize(round.answer) : null
  return gameBanks[gameType].find((candidate) => normalize(candidate.answer) === answer)?.id
}

export function getPlayedContentIds(gameType: ChallengeGameType, snapshots: string[]) {
  const playedIds = new Set<string>()

  for (const snapshot of snapshots) {
    try {
      const parsed = JSON.parse(snapshot) as { rounds?: Array<{ id?: string; answer?: string }> }
      for (const round of parsed.rounds ?? []) {
        const id = identifyRound(gameType, round)
        if (id) playedIds.add(id)
      }
    } catch {
      // Ignore malformed or legacy data that cannot be mapped to a bank item.
    }
  }

  return playedIds
}

export function createChallengeSnapshot(gameType: ChallengeGameType, playedIds = new Set<string>()) {
  const availableRounds = shuffle(gameBanks[gameType].filter((round) => !playedIds.has(round.id)))
  if (availableRounds.length === 0) return null

  return { rounds: availableRounds.slice(0, roundsPerChallenge) }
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
