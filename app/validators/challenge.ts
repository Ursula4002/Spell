import vine from '@vinejs/vine'

export const createChallengeValidator = vine.create({
  opponentStudentId: vine.number(),
  gameType: vine.enum(['word_scramble', 'riddle_duel', 'crossword_duel', 'word_search_duel']),
  durationMinutes: vine.number(),
})

export const createSoloChallengeValidator = vine.create({
  gameType: vine.enum(['word_scramble', 'riddle_duel', 'crossword_duel', 'word_search_duel']),
  durationMinutes: vine.number(),
})

export const submitChallengeValidator = vine.create({
  answers: vine.array(vine.string().trim().maxLength(160).nullable()).optional(),
})
