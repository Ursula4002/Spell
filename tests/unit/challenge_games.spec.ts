import { test } from '@japa/runner'
import {
  createChallengeSnapshot,
  getPublicChallengeRounds,
  scoreChallenge,
} from '#services/challenge_games'

test.group('challenge game content', () => {
  test('creates five distinct riddles without teacher vocabulary', ({ assert }) => {
    const snapshot = createChallengeSnapshot('riddle_duel', [])

    assert.isNotNull(snapshot)
    if (!snapshot) throw new Error('Expected the riddle bank to provide a challenge')
    assert.equal(snapshot.rounds.length, 5)
    assert.equal(new Set(snapshot.rounds.map((round) => round.id)).size, 5)
    assert.isTrue(snapshot.rounds.every((round) => round.id.startsWith('riddle:')))

    const publicRounds = getPublicChallengeRounds('riddle_duel', JSON.stringify(snapshot))
    assert.isTrue(publicRounds.every((round) => typeof round.prompt === 'string'))
  })

  test('rotates previously used riddles behind unused ones', ({ assert }) => {
    const firstChallenge = createChallengeSnapshot('riddle_duel', [])
    assert.isNotNull(firstChallenge)
    if (!firstChallenge) throw new Error('Expected the riddle bank to provide a challenge')

    const usedId = firstChallenge.rounds[0].id
    const usage = new Map([[usedId, { count: 1, lastUsedAt: Date.now() }]])
    const nextChallenge = createChallengeSnapshot('riddle_duel', [], usage)

    assert.isNotNull(nextChallenge)
    if (!nextChallenge) throw new Error('Expected unused riddles to remain available')
    assert.isFalse(nextChallenge.rounds.some((round) => round.id === usedId))
  })

  test('keeps Word Scramble tied to teacher vocabulary', ({ assert }) => {
    const entries = [
      { id: 1, term: 'curious', teacherDefinition: 'Eager to learn something.' },
      { id: 2, term: 'patient', teacherDefinition: 'Able to wait calmly.' },
      { id: 3, term: 'whisper', teacherDefinition: 'To speak very quietly.' },
      { id: 4, term: 'journey', teacherDefinition: 'A trip from one place to another.' },
      { id: 5, term: 'genuine', teacherDefinition: 'Real and sincere.' },
    ]
    const snapshot = createChallengeSnapshot('word_scramble', entries)

    assert.isNotNull(snapshot)
    if (!snapshot) throw new Error('Expected five vocabulary entries to create a challenge')
    assert.equal(snapshot.rounds.length, 5)
    assert.isTrue(snapshot.rounds.every((round) => round.id.startsWith('vocabulary:')))
    assert.equal(scoreChallenge(JSON.stringify(snapshot), [snapshot.rounds[0].answer]), 1)
  })
})
