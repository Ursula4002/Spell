export const challengeGameNames = {
  word_scramble: 'Word Scramble Duel',
  riddle_duel: 'Riddle Duel',
} as const

export type ChallengeGameType = keyof typeof challengeGameNames

const gameTemplates = {
  word_scramble: {
    rounds: [
      {
        scramble: 'peridysenit',
        clue: 'Finding something valuable or delightful without looking for it.',
        answer: 'serendipity',
        acceptedAnswers: ['serendipity'],
      },
      {
        scramble: 'tuncrelat',
        clue: 'Unwilling or hesitant to do something.',
        answer: 'reluctant',
        acceptedAnswers: ['reluctant'],
      },
      {
        scramble: 'bteslu',
        clue: 'Not immediately obvious or easy to notice.',
        answer: 'subtle',
        acceptedAnswers: ['subtle'],
      },
      {
        scramble: 'cutiouselm',
        clue: 'Extremely careful about details.',
        answer: 'meticulous',
        acceptedAnswers: ['meticulous'],
      },
      {
        scramble: 'ateconsider',
        clue: 'Thoughtful about other people’s needs and feelings.',
        answer: 'considerate',
        acceptedAnswers: ['considerate'],
      },
    ],
  },
  riddle_duel: {
    rounds: [
      {
        prompt: 'The more steps you take, the more of me you leave behind. What am I?',
        answer: 'footsteps',
        acceptedAnswers: ['footsteps', 'footprints'],
      },
      {
        prompt: 'I have keys but no locks, space but no room, and an Enter key but no door. What am I?',
        answer: 'keyboard',
        acceptedAnswers: ['keyboard'],
      },
      {
        prompt: 'What word becomes shorter when you add two letters to it?',
        answer: 'short',
        acceptedAnswers: ['short'],
      },
      {
        prompt: 'I can be cracked, made, told, and played. What am I?',
        answer: 'joke',
        acceptedAnswers: ['joke'],
      },
      {
        prompt: 'What gets wetter the more it dries?',
        answer: 'towel',
        acceptedAnswers: ['towel'],
      },
    ],
  },
} satisfies Record<ChallengeGameType, { rounds: Array<Record<string, unknown>> }>

export function createChallengeSnapshot(gameType: ChallengeGameType) {
  return JSON.parse(JSON.stringify(gameTemplates[gameType])) as {
    rounds: Array<{
      scramble?: string
      clue?: string
      prompt?: string
      answer: string
      acceptedAnswers: string[]
    }>
  }
}

export function getPublicChallengeRounds(gameType: ChallengeGameType, snapshot: string) {
  const challenge = JSON.parse(snapshot) as ReturnType<typeof createChallengeSnapshot>

  return challenge.rounds.map((round) =>
    gameType === 'word_scramble'
      ? { scramble: round.scramble, clue: round.clue }
      : { prompt: round.prompt }
  )
}

export function scoreChallenge(snapshot: string, answers: string[]) {
  const challenge = JSON.parse(snapshot) as ReturnType<typeof createChallengeSnapshot>
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('en-US')
      .replace(/[^a-z0-9]/g, '')

  return challenge.rounds.reduce((score, round, index) => {
    const submittedAnswer = normalize(answers[index] || '')
    const accepted = round.acceptedAnswers.map(normalize)
    return score + Number(accepted.includes(submittedAnswer))
  }, 0)
}
