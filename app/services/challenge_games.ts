export const challengeGameNames = {
  word_scramble: 'Word Scramble Duel',
  riddle_duel: "The Sphinx's Trial",
  crossword_duel: 'Crossword Challenge',
  word_search_duel: 'Word Search Duel',
} as const

export type ChallengeGameType = keyof typeof challengeGameNames

const roundsPerChallenge = 5
const wordsPerWordSearch = 7
const wordSearchRows = 5
const wordSearchColumns = 8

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

function toGridWord(value: string) {
  return normalize(value).replace(/[^a-z]/g, '')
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

function createWordSearchGrid(words: string[]) {
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]]
  const orderedWords = shuffle(words).sort((first, second) => second.length - first.length)

  for (let boardAttempt = 0; boardAttempt < 80; boardAttempt++) {
    const grid = Array.from({ length: wordSearchRows }, () => Array(wordSearchColumns).fill(''))
    const placements = new Map<string, string>()
    let allPlaced = true

    for (const word of orderedWords) {
      let placed = false
      for (let attempt = 0; attempt < 250 && !placed; attempt++) {
        const [rowStep, columnStep] = directions[Math.floor(Math.random() * directions.length)]
        const row = Math.floor(Math.random() * wordSearchRows)
        const column = Math.floor(Math.random() * wordSearchColumns)
        const endRow = row + rowStep * (word.length - 1)
        const endColumn = column + columnStep * (word.length - 1)
        if (
          endRow < 0 ||
          endRow >= wordSearchRows ||
          endColumn < 0 ||
          endColumn >= wordSearchColumns
        ) continue

        const fits = Array.from(word).every((letter, index) => {
          const existing = grid[row + rowStep * index][column + columnStep * index]
          return !existing || existing === letter
        })
        if (!fits) continue

        const path: string[] = []
        Array.from(word).forEach((letter, index) => {
          const targetRow = row + rowStep * index
          const targetColumn = column + columnStep * index
          grid[targetRow][targetColumn] = letter
          path.push(`${targetRow},${targetColumn}`)
        })
        placements.set(word, path.join(';'))
        placed = true
      }
      if (!placed) {
        allPlaced = false
        break
      }
    }

    if (allPlaced) {
      return {
        grid: grid.map((row) => row.map((letter) => letter || String.fromCharCode(65 + Math.floor(Math.random() * 26)))),
        placements,
      }
    }
  }

  if (words.length <= wordSearchRows) {
    const grid = Array.from({ length: wordSearchRows }, () => Array(wordSearchColumns).fill(''))
    const placements = new Map<string, string>()
    for (const [row, word] of shuffle(words).entries()) {
      const startColumn = Math.floor(Math.random() * (wordSearchColumns - word.length + 1))
      const reversed = Math.random() < 0.5
      const path = Array.from(word, (_, index) => {
        const column = reversed ? startColumn + word.length - index - 1 : startColumn + index
        return `${row},${column}`
      })
      Array.from(word).forEach((letter, index) => {
        const column = reversed ? startColumn + word.length - index - 1 : startColumn + index
        grid[row][column] = letter
      })
      placements.set(word, path.join(';'))
    }
    return {
      grid: grid.map((row) => row.map((letter) => letter || String.fromCharCode(65 + Math.floor(Math.random() * 26)))),
      placements,
    }
  }

  if (words.every((word) => word.length <= wordSearchRows) && words.length <= wordSearchColumns) {
    const grid = Array.from({ length: wordSearchRows }, () => Array(wordSearchColumns).fill(''))
    const placements = new Map<string, string>()
    for (const [column, word] of shuffle(words).entries()) {
      const startRow = Math.floor(Math.random() * (wordSearchRows - word.length + 1))
      const reversed = Math.random() < 0.5
      const path = Array.from(word, (_, index) => {
        const row = reversed ? startRow + word.length - index - 1 : startRow + index
        return `${row},${column}`
      })
      Array.from(word).forEach((letter, index) => {
        const row = reversed ? startRow + word.length - index - 1 : startRow + index
        grid[row][column] = letter
      })
      placements.set(word, path.join(';'))
    }
    return {
      grid: grid.map((row) => row.map((letter) => letter || String.fromCharCode(65 + Math.floor(Math.random() * 26)))),
      placements,
    }
  }

  return null
}

export function countDistinctVocabularyTerms(entries: VocabularyGameEntry[]) {
  return new Set(
    entries
      .map((entry) => toGridWord(entry.term))
      .filter((term) => term.length > 1 && term.length <= wordSearchColumns)
  ).size
}

export function getChallengeRoundCount(gameType: ChallengeGameType, availableCount = Infinity) {
  if (gameType !== 'word_search_duel') return roundsPerChallenge
  if (availableCount >= wordsPerWordSearch) return wordsPerWordSearch
  if (availableCount >= roundsPerChallenge) return roundsPerChallenge
  return 0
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

  const uniqueEntries = new Map<string, VocabularyGameEntry>()
  for (const entry of vocabularyEntries) {
    const key = gameType === 'word_search_duel' ? toGridWord(entry.term) : String(entry.id)
    if (
      key &&
      (gameType !== 'word_search_duel' || key.length > 1 && key.length <= wordSearchColumns) &&
      !uniqueEntries.has(key)
    ) uniqueEntries.set(key, entry)
  }
  const distinctEntries = Array.from(uniqueEntries.values())
  const availableEntries = shuffle(distinctEntries).sort((first, second) => {
    const firstUsage = usage.get(`vocabulary:${first.id}`) ?? { count: 0, lastUsedAt: 0 }
    const secondUsage = usage.get(`vocabulary:${second.id}`) ?? { count: 0, lastUsedAt: 0 }
    return (
      firstUsage.count - secondUsage.count ||
      firstUsage.lastUsedAt - secondUsage.lastUsedAt ||
      (gameType === 'word_search_duel'
        ? toGridWord(first.term).length - toGridWord(second.term).length
        : 0)
    )
  })
  const requiredCount = getChallengeRoundCount(gameType, availableEntries.length)
  if (requiredCount === 0) return null
  let selectedEntries = availableEntries.slice(0, requiredCount)
  while (selectedEntries.length < requiredCount && availableEntries.length) {
    selectedEntries.push(availableEntries[selectedEntries.length % availableEntries.length])
  }
  const buildVocabularyRounds = (entries: VocabularyGameEntry[]) => entries.map((entry) => {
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

    if (gameType === 'crossword_duel') {
      const answerLength = normalize(answer).length
      let letterIndex = 0
      return {
        ...shared,
        clue: entry.teacherDefinition,
        answerLength,
        cells: Array.from(answer.toLocaleUpperCase('en-US').replace(/[^A-Z0-9 ]/g, ''), (character) =>
          character === ' ' ? null : letterIndex++
        ),
      }
    }

    return shared
  })
  let rounds = buildVocabularyRounds(selectedEntries)

  if (rounds.length !== requiredCount) return null
  if (gameType === 'word_search_duel') {
    let wordSearch = createWordSearchGrid(rounds.map((round) => toGridWord(round.answer)))
    if (!wordSearch && requiredCount === wordsPerWordSearch) {
      selectedEntries = availableEntries.slice(0, roundsPerChallenge)
      rounds = buildVocabularyRounds(selectedEntries)
      wordSearch = createWordSearchGrid(rounds.map((round) => toGridWord(round.answer)))
    }
    if (!wordSearch) return null
    return {
      rounds: rounds.map((round) => ({
        ...round,
        path: wordSearch.placements.get(toGridWord(round.answer)),
      })),
      grid: wordSearch.grid,
    }
  }

  return { rounds }
}

export function getPublicChallengeGrid(gameType: ChallengeGameType, snapshot: string) {
  if (gameType !== 'word_search_duel') return []
  const challenge = JSON.parse(snapshot) as { grid?: string[][] }
  return challenge.grid ?? []
}

export function getPublicChallengeRounds(gameType: ChallengeGameType, snapshot: string) {
  const challenge = JSON.parse(snapshot) as NonNullable<ReturnType<typeof createChallengeSnapshot>> | null
  if (!challenge) return []

  return challenge.rounds.map((round) => {
    if (gameType === 'word_scramble') {
      return {
        scramble: 'scramble' in round ? round.scramble : undefined,
        clue: 'clue' in round ? round.clue : undefined,
      }
    }
    if (gameType === 'crossword_duel') {
      return {
        clue: 'clue' in round ? round.clue : undefined,
        answerLength: 'answerLength' in round ? round.answerLength : undefined,
        cells: 'cells' in round ? round.cells : [],
      }
    }
    return { prompt: 'prompt' in round ? round.prompt : undefined }
  })
}

export function scoreChallenge(snapshot: string, answers: string[], gameType?: ChallengeGameType) {
  const challenge = JSON.parse(snapshot) as NonNullable<ReturnType<typeof createChallengeSnapshot>>

  if (gameType === 'word_search_duel') {
    const canonicalPath = (path: string) => {
      const cells = path.split(';')
      const reversed = [...cells].reverse()
      return cells.join(';') < reversed.join(';') ? cells.join(';') : reversed.join(';')
    }
    const hiddenPaths = new Set(
      challenge.rounds
        .map((round) => ('path' in round ? round.path : undefined))
        .filter((path): path is string => Boolean(path))
        .map(canonicalPath)
    )
    const selectedPaths = new Set(answers.map(canonicalPath).filter((path) => hiddenPaths.has(path)))
    return selectedPaths.size
  }

  return challenge.rounds.reduce((score, round, index) => {
    const submittedAnswer = normalize(answers[index] || '')
    const accepted = round.acceptedAnswers.map(normalize)
    return score + Number(accepted.includes(submittedAnswer))
  }, 0)
}
