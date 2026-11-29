import Student from '#models/student'
import type User from '#models/user'
import {
  createChallengeValidator,
  createSoloChallengeValidator,
  submitChallengeValidator,
} from '#validators/challenge'
import {
  challengeGameNames,
  countDistinctVocabularyTerms,
  createChallengeSnapshot,
  getPublicChallengeGrid,
  getPublicChallengeRounds,
  scoreChallenge,
  type ChallengeGameType,
} from '#services/challenge_games'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'

function getChallengeDisplayName(gameType: ChallengeGameType, isSolo: boolean) {
  if (!isSolo) return challengeGameNames[gameType]
  if (gameType === 'word_scramble') return 'Word Scramble Practice'
  if (gameType === 'crossword_duel') return 'Crossword Practice'
  if (gameType === 'word_search_duel') return 'Word Search Practice'
  return challengeGameNames[gameType]
}

export default class ChallengeInvitationsController {
  async requestVocabulary({ auth, request, response, session }: HttpContext) {
    const user = auth.user as User
    if (!user.studentId) return response.forbidden()

    const openRequest = await db
      .from('vocabulary_requests')
      .where('student_id', user.studentId)
      .where('status', 'open')
      .first()

    if (!openRequest) {
      const requestedAt = DateTime.now().toSQL()!
      const latestVocabularyEntry = await db.from('vocabulary_entries').max('id as id').first()
      await db.table('vocabulary_requests').insert({
        student_id: user.studentId,
        requested_by_user_id: user.id,
        status: 'open',
        created_at: requestedAt,
      })
      await db
        .from('students')
        .where('id', user.studentId)
        .update({
          vocabulary_updates_seen_at: requestedAt,
          vocabulary_updates_seen_entry_id: Number(latestVocabularyEntry?.id ?? 0),
        })
    }

    session.flash('vocabularyRequestConfirmation', {
      opponentStudentId: request.input('opponentStudentId'),
      gameType: request.input('gameType'),
      durationMinutes: request.input('durationMinutes'),
      mode: request.input('mode') === 'solo' ? 'solo' : 'duel',
    })
    session.flash('success', 'Your teachers have been notified.')
    return response.redirect().toRoute('learner.challenges.index')
  }

  async index({ auth, session, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()

    await this.purgeOldHistory()

    const opponents = await db
      .from('students')
      .join('users as accounts', 'accounts.student_id', 'students.id')
      .whereNull('students.archived_at')
      .whereNull('accounts.archived_at')
      .where('accounts.role', 'student')
      .whereNot('students.id', student.id)
      .select('students.id', 'students.full_name as fullName')
      .orderBy('students.full_name', 'asc')

    const vocabularyEntryCount = await db
      .from('vocabulary_entries')
      .whereNotNull('teacher_definition')
      .countDistinct('id as count')

    const activeInvitations = await db
      .from('challenge_invitations as challenges')
      .join('students as challengers', 'challengers.id', 'challenges.challenger_student_id')
      .join('students as opponents', 'opponents.id', 'challenges.opponent_student_id')
      .whereNot('challenges.status', 'completed')
      .where((query) =>
        query
          .where('challenges.challenger_student_id', student.id)
          .orWhere('challenges.opponent_student_id', student.id)
      )
      .select(
        'challenges.id',
        'challenges.game_type as gameType',
        'challenges.status',
        'challenges.created_at as createdAt',
        'challenges.challenger_student_id as challengerStudentId',
        'challenges.opponent_student_id as opponentStudentId',
        'challenges.challenge_data as challengeData',
        'challengers.full_name as challengerName',
        'opponents.full_name as opponentName'
      )
      .orderBy('challenges.created_at', 'desc')

    const recentCompletedInvitations = await db
      .from('challenge_invitations as challenges')
      .join('students as challengers', 'challengers.id', 'challenges.challenger_student_id')
      .join('students as opponents', 'opponents.id', 'challenges.opponent_student_id')
      .where('challenges.status', 'completed')
      .where((query) =>
        query
          .where('challenges.challenger_student_id', student.id)
          .orWhere('challenges.opponent_student_id', student.id)
      )
      .select(
        'challenges.id',
        'challenges.game_type as gameType',
        'challenges.status',
        'challenges.created_at as createdAt',
        'challenges.challenger_student_id as challengerStudentId',
        'challenges.opponent_student_id as opponentStudentId',
        'challenges.challenge_data as challengeData',
        'challengers.full_name as challengerName',
        'opponents.full_name as opponentName'
      )
      .orderBy('challenges.completed_at', 'desc')
      .limit(5)

    const invitations = [...activeInvitations, ...recentCompletedInvitations]

    const pendingNotifications = await db
      .from('challenge_invitations as challenges')
      .join('students as challengers', 'challengers.id', 'challenges.challenger_student_id')
      .where('challenges.opponent_student_id', student.id)
      .where('challenges.status', 'pending')
      .whereNull('challenges.recipient_notified_at')
      .select(
        'challenges.id',
        'challenges.game_type as gameType',
        'challengers.full_name as challengerName'
      )
      .orderBy('challenges.created_at', 'asc')

    let challengeInvitationMessage: string | null = null
    if (pendingNotifications.length) {
      const now = DateTime.now().toSQL()!
      await db
        .from('challenge_invitations')
        .whereIn(
          'id',
          pendingNotifications.map((invitation) => invitation.id)
        )
        .update({ recipient_notified_at: now })

      const firstInvitation = pendingNotifications[0]
      const gameName = challengeGameNames[firstInvitation.gameType as ChallengeGameType]
      const extraCount = pendingNotifications.length - 1
      const extraMessage = extraCount ? ` and ${extraCount} more` : ''
      challengeInvitationMessage = `${firstInvitation.challengerName} invited you to a ${gameName}${extraMessage}.`
    }

    const attempts = await db
      .from('challenge_attempts')
      .whereIn(
        'challenge_id',
        invitations.map((invitation) => invitation.id)
      )
      .select('challenge_id as challengeId', 'student_id as studentId', 'score')
    const challenges = invitations.map((invitation) => ({
      ...invitation,
      isSolo: invitation.challengerStudentId === invitation.opponentStudentId,
      otherStudentName:
        invitation.challengerStudentId === student.id
          ? invitation.challengerStudentId === invitation.opponentStudentId
            ? null
            : invitation.opponentName
          : invitation.challengerName,
      direction: invitation.opponentStudentId === student.id ? 'incoming' : 'outgoing',
      gameName: getChallengeDisplayName(
        invitation.gameType as ChallengeGameType,
        invitation.challengerStudentId === invitation.opponentStudentId
      ),
      totalRounds: (JSON.parse(invitation.challengeData) as { rounds: unknown[] }).rounds.length,
      myAttempt: attempts.find(
        (attempt) => attempt.challengeId === invitation.id && attempt.studentId === student.id
      ),
      opponentAttempt: attempts.find(
        (attempt) => attempt.challengeId === invitation.id && attempt.studentId !== student.id
      ),
    }))
    const pendingCount = invitations.filter(
      (invitation) => invitation.opponentStudentId === student.id && invitation.status === 'pending'
    ).length
    const displayedChallenges = challenges.sort(
      (first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    )
    const olderChallengeCount = await db
      .from('challenge_invitations')
      .where('status', 'completed')
      .where((query) =>
        query.where('challenger_student_id', student.id).orWhere('opponent_student_id', student.id)
      )
      .count('* as count')

    return view.render('pages/learner/challenges', {
      student,
      opponents,
      challenges: displayedChallenges,
      challengeResultMessage: null,
      olderChallengeCount: Math.max(
        Number(olderChallengeCount[0]?.count ?? 0) - recentCompletedInvitations.length,
        0
      ),
      pendingCount,
      challengeInvitationMessage,
      vocabularyEntryCount: Number(vocabularyEntryCount[0]?.count ?? 0),
      challengeReusePrompt: session.flashMessages.get('challengeReusePrompt'),
      wordSearchVocabularyPrompt: session.flashMessages.get('wordSearchVocabularyPrompt'),
      vocabularyRequestConfirmation: session.flashMessages.get('vocabularyRequestConfirmation'),
    })
  }

  async history({ auth, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const cutoff = DateTime.now().minus({ days: 30 }).toSQL()!
    await this.purgeOldHistory()
    const challengeRows = await db
      .from('challenge_invitations as challenges')
      .join('students as challengers', 'challengers.id', 'challenges.challenger_student_id')
      .join('students as opponents', 'opponents.id', 'challenges.opponent_student_id')
      .where('challenges.status', 'completed')
      .where('challenges.completed_at', '>=', cutoff)
      .where((query) =>
        query
          .where('challenges.challenger_student_id', student.id)
          .orWhere('challenges.opponent_student_id', student.id)
      )
      .select(
        'challenges.id',
        'challenges.game_type as gameType',
        'challenges.created_at as createdAt',
        'challenges.completed_at as completedAt',
        'challenges.challenge_data as challengeData',
        'challenges.challenger_student_id as challengerStudentId',
        'challenges.opponent_student_id as opponentStudentId',
        'challengers.full_name as challengerName',
        'opponents.full_name as opponentName'
      )
      .orderBy('challenges.completed_at', 'desc')
    const attempts = await db
      .from('challenge_attempts')
      .whereIn(
        'challenge_id',
        challengeRows.map((challenge) => challenge.id)
      )
      .select('challenge_id as challengeId', 'student_id as studentId', 'score')
    const history = challengeRows.map((challenge) => ({
      ...challenge,
      isSolo: challenge.challengerStudentId === challenge.opponentStudentId,
      otherStudentName:
        challenge.challengerStudentId === student.id
          ? challenge.challengerStudentId === challenge.opponentStudentId
            ? null
            : challenge.opponentName
          : challenge.challengerName,
      gameName: getChallengeDisplayName(
        challenge.gameType as ChallengeGameType,
        challenge.challengerStudentId === challenge.opponentStudentId
      ),
      completedDate: DateTime.fromJSDate(new Date(challenge.completedAt)).toFormat(
        'MMM d, yyyy · h:mm a'
      ),
      totalRounds: (JSON.parse(challenge.challengeData) as { rounds: unknown[] }).rounds.length,
      myAttempt: attempts.find(
        (attempt) => attempt.challengeId === challenge.id && attempt.studentId === student.id
      ),
      opponentAttempt: attempts.find(
        (attempt) => attempt.challengeId === challenge.id && attempt.studentId !== student.id
      ),
    }))
    return view.render('pages/learner/challenge_history', {
      student,
      challenges: history,
      challengeInvitationMessage: null,
      challengeResultMessage: null,
    })
  }

  private async purgeOldHistory() {
    const cutoff = DateTime.now().minus({ days: 30 }).toSQL()!
    await db
      .from('challenge_invitations')
      .where('status', 'completed')
      .where('completed_at', '<', cutoff)
      .delete()
  }

  async store({ auth, request, response, session }: HttpContext) {
    if (request.input('mode') === 'solo') {
      return this.storeSolo({ auth, request, response, session } as HttpContext)
    }

    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const { opponentStudentId, gameType, durationMinutes } =
      await request.validateUsing(createChallengeValidator)

    if (![2, 3, 4, 5].includes(durationMinutes)) {
      session.flash('error', 'Choose a challenge duration between two and five minutes.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    if (opponentStudentId === student.id) {
      session.flash('error', 'Choose another student for your challenge.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    const opponent = await db
      .from('students')
      .join('users as accounts', 'accounts.student_id', 'students.id')
      .where('students.id', opponentStudentId)
      .whereNull('students.archived_at')
      .whereNull('accounts.archived_at')
      .where('accounts.role', 'student')
      .select('students.id')
      .first()

    if (!opponent) {
      session.flash('error', 'That student account is not available for challenges.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    const vocabularyEntries =
      gameType !== 'riddle_duel'
        ? await db
            .from('vocabulary_entries')
            .whereNotNull('teacher_definition')
            .select(
              'id',
              'term',
              'teacher_definition as teacherDefinition',
              'example_sentence as exampleSentence'
            )
        : []

    if (
      gameType !== 'riddle_duel' &&
      gameType !== 'word_search_duel' &&
      vocabularyEntries.length === 0
    ) {
      session.flash('error', 'Your teacher has not added vocabulary for challenges yet.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    if (gameType === 'word_search_duel' && countDistinctVocabularyTerms(vocabularyEntries) < 5) {
      session.flash(
        'wordSearchVocabularyPrompt',
        { mode: 'duel', opponentStudentId, durationMinutes }
      )
      return response.redirect().toRoute('learner.challenges.index')
    }

    if (
      gameType !== 'riddle_duel' &&
      gameType !== 'word_search_duel' &&
      vocabularyEntries.length < 5 &&
      request.input('reuseVocabulary') !== 'true'
    ) {
      session.flash('challengeReusePrompt', {
        opponentStudentId,
        gameType,
        durationMinutes,
        availableCount: vocabularyEntries.length,
      })
      return response.redirect().toRoute('learner.challenges.index')
    }

    const snapshot = await this.createSnapshot(gameType, vocabularyEntries)

    if (!snapshot) {
      session.flash(
        gameType === 'word_search_duel' ? 'wordSearchVocabularyPrompt' : 'error',
        gameType === 'word_search_duel'
          ? { mode: 'duel', opponentStudentId, durationMinutes }
          : gameType !== 'riddle_duel'
            ? 'A challenge needs five different vocabulary entries. Ask your teacher to add at least five entries with definitions before starting a challenge.'
            : 'The Sphinx is out of riddles for now. Please try again later.'
      )
      return response.redirect().toRoute('learner.challenges.index')
    }

    const now = DateTime.now().toSQL()!
    const [created] = await db
      .table('challenge_invitations')
      .insert({
        challenger_student_id: student.id,
        opponent_student_id: opponent.id,
        game_type: gameType,
        status: 'pending',
        challenge_data: JSON.stringify({ ...snapshot, durationSeconds: durationMinutes * 60 }),
        created_at: now,
      })
      .returning('id')
    const challengeId = typeof created === 'number' ? created : created.id

    session.flash('success', 'Challenge invitation sent!')
    return response.redirect().toRoute('learner.challenges.show', { id: challengeId })
  }

  async storeSolo({ auth, request, response, session }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const { gameType, durationMinutes } = await request.validateUsing(createSoloChallengeValidator)

    if (![2, 3, 4, 5].includes(durationMinutes)) {
      session.flash('error', 'Choose a challenge duration between two and five minutes.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    const vocabularyEntries =
      gameType !== 'riddle_duel'
        ? await db
            .from('vocabulary_entries')
            .whereNotNull('teacher_definition')
            .select(
              'id',
              'term',
              'teacher_definition as teacherDefinition',
              'example_sentence as exampleSentence'
            )
        : []

    if (
      gameType !== 'riddle_duel' &&
      gameType !== 'word_search_duel' &&
      vocabularyEntries.length === 0
    ) {
      session.flash('error', 'Your teacher has not added vocabulary for challenges yet.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    if (gameType === 'word_search_duel' && countDistinctVocabularyTerms(vocabularyEntries) < 5) {
      session.flash(
        'wordSearchVocabularyPrompt',
        { mode: 'solo', durationMinutes }
      )
      return response.redirect().toRoute('learner.challenges.index')
    }

    if (
      gameType !== 'riddle_duel' &&
      gameType !== 'word_search_duel' &&
      vocabularyEntries.length < 5 &&
      request.input('reuseVocabulary') !== 'true'
    ) {
      session.flash('challengeReusePrompt', {
        mode: 'solo',
        gameType,
        durationMinutes,
        availableCount: vocabularyEntries.length,
      })
      return response.redirect().toRoute('learner.challenges.index')
    }

    const snapshot = await this.createSnapshot(gameType, vocabularyEntries)
    if (!snapshot) {
      session.flash(
        gameType === 'word_search_duel' ? 'wordSearchVocabularyPrompt' : 'error',
        gameType === 'word_search_duel'
          ? { mode: 'solo', durationMinutes }
          : 'The challenge could not be created. Please try again.'
      )
      return response.redirect().toRoute('learner.challenges.index')
    }

    const now = DateTime.now().toSQL()!
    const [created] = await db
      .table('challenge_invitations')
      .insert({
        challenger_student_id: student.id,
        opponent_student_id: student.id,
        game_type: gameType,
        status: 'accepted',
        challenge_data: JSON.stringify({ ...snapshot, durationSeconds: durationMinutes * 60 }),
        created_at: now,
        accepted_at: now,
      })
      .returning('id')
    const challengeId = typeof created === 'number' ? created : created.id

    session.flash('success', 'Your solo practice is ready. Good luck!')
    return response.redirect().toRoute('learner.challenges.show', { id: challengeId })
  }

  private async createSnapshot(
    gameType: ChallengeGameType,
    vocabularyEntries: Parameters<typeof createChallengeSnapshot>[1]
  ) {
    const playedChallenges = await db
      .from('challenge_invitations')
      .where('status', 'completed')
      .select('challenge_data as challengeData', 'completed_at as completedAt')
      .orderBy('completed_at', 'asc')
    const usage = new Map<string, { count: number; lastUsedAt: number }>()
    for (const challenge of playedChallenges) {
      try {
        const data = JSON.parse(challenge.challengeData) as { rounds?: Array<{ id?: string }> }
        const usedIds = new Set((data.rounds ?? []).map((round) => round.id).filter(Boolean))
        const completedAt = challenge.completedAt ? new Date(challenge.completedAt).getTime() : 0
        for (const id of usedIds) {
          const previous = usage.get(id!) ?? { count: 0, lastUsedAt: 0 }
          usage.set(id!, { count: previous.count + 1, lastUsedAt: completedAt })
        }
      } catch {
        // Ignore malformed or legacy snapshots.
      }
    }
    return createChallengeSnapshot(gameType, vocabularyEntries, usage)
  }

  async show({ auth, params, response, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const challenge = await db
      .from('challenge_invitations')
      .where('id', params.id)
      .where((query) =>
        query.where('challenger_student_id', student.id).orWhere('opponent_student_id', student.id)
      )
      .first()

    if (!challenge) return response.notFound('Challenge not found')

    const [challenger, opponent, attempts] = await Promise.all([
      Student.query().where('id', challenge.challenger_student_id).firstOrFail(),
      Student.query().where('id', challenge.opponent_student_id).firstOrFail(),
      db
        .from('challenge_attempts as attempts')
        .join('students', 'students.id', 'attempts.student_id')
        .where('attempts.challenge_id', challenge.id)
        .select(
          'attempts.student_id as studentId',
          'attempts.score',
          'attempts.completed_at as completedAt',
          'students.full_name as studentName'
        ),
    ])
    const gameType = challenge.game_type as ChallengeGameType
    const myAttempt = attempts.find((attempt) => attempt.studentId === student.id)
    const opponentAttempt = attempts.find((attempt) => attempt.studentId !== student.id)
    const isSolo = challenge.challenger_student_id === challenge.opponent_student_id
    const allPlayersFinished = attempts.length === (isSolo ? 1 : 2)
    if (allPlayersFinished) await this.markChallengeResultSeen(challenge.id, student.id)
    const snapshot = JSON.parse(challenge.challenge_data) as NonNullable<
      ReturnType<typeof createChallengeSnapshot>
    > & { durationSeconds?: number }
    const durationSeconds =
      snapshot.durationSeconds && [120, 180, 240, 300].includes(snapshot.durationSeconds)
        ? snapshot.durationSeconds
        : 180
    let winnerName: string | null = null

    if (allPlayersFinished && !isSolo) {
      if (attempts[0].score > attempts[1].score) winnerName = attempts[0].studentName
      if (attempts[1].score > attempts[0].score) winnerName = attempts[1].studentName
    }

    let lexWord: {
      id: number
      term: string
      definition: string | null
      example: string | null
    } | null = null
    let lexMessage = ''
    if (myAttempt) {
      if (gameType !== 'riddle_duel') {
        const challengeEntryIds = snapshot.rounds
          .map((round) => Number(round.id?.replace('vocabulary:', '')))
          .filter(Number.isSafeInteger)
        const vocabularyCandidates = await db
          .from('vocabulary_entries')
          .whereNotNull('teacher_definition')
          .whereNotIn('id', challengeEntryIds)
          .select('id', 'term', 'teacher_definition as definition', 'example_sentence as example')
          .orderBy('id', 'asc')

        if (vocabularyCandidates.length) {
          const stableIndex =
            (Number(challenge.id) + Number(student.id)) % vocabularyCandidates.length
          lexWord = vocabularyCandidates[stableIndex]
        }
      }

      lexMessage = this.getLexMessage(
        gameType,
        myAttempt.score,
        opponentAttempt?.score ?? null,
        snapshot.rounds.length,
        isSolo
      )
    }

    return view.render('pages/learner/challenge', {
      student,
      challenge,
      isSolo,
      challenger,
      opponent,
      attempts,
      myAttempt,
      hasOpponentAttempt: Boolean(opponentAttempt),
      allPlayersFinished,
      winnerName,
      lexWord,
      lexMessage,
      answerKey: allPlayersFinished
        ? snapshot.rounds.map((round, index) => ({ answer: round.answer, number: index + 1 }))
        : [],
      totalRounds: snapshot.rounds.length,
      durationSeconds,
      durationMinutes: durationSeconds / 60,
      gameName: getChallengeDisplayName(gameType, isSolo),
      challengeIntroMessage:
        gameType === 'word_search_duel'
          ? isSolo
            ? 'Find the hidden words by dragging across the letters horizontally or vertically. How many can you spot before time runs out?'
            : 'Find the hidden words by dragging across the letters horizontally or vertically. How many can you spot before your opponent does?'
          : gameType === 'crossword_duel'
            ? isSolo
              ? 'The crossword is ready! Read each clue, fill in the matching word, and see how many you can uncover before time runs out.'
              : 'The crossword is ready! Read each clue, fill in the matching word, and see how many you can uncover before your classmate does.'
            : gameType === 'riddle_duel'
              ? isSolo
                ? "The Sphinx has a riddle for you! Read each one carefully and see if you can uncover the answer before time runs out. Think you've got what it takes?"
                : "The Sphinx has a riddle for you! Read each riddle carefully and see if you can uncover the answer before your opponent does. Think you've got what it takes?"
              : null,
      rounds: getPublicChallengeRounds(gameType, challenge.challenge_data).map((round, index) => ({
        ...round,
        number: index + 1,
      })),
      wordSearchCells: getPublicChallengeGrid(gameType, challenge.challenge_data).flatMap(
        (row, rowIndex) =>
          row.map((letter, columnIndex) => ({ letter, row: rowIndex, column: columnIndex }))
      ),
      isOpponent: !isSolo && challenge.opponent_student_id === student.id,
    })
  }

  async status({ auth, params, response }: HttpContext) {
    const user = auth.user as User
    if (!user.studentId) return response.forbidden()

    const student = await Student.query()
      .where('id', user.studentId)
      .whereNull('archivedAt')
      .firstOrFail()
    const challenge = await db
      .from('challenge_invitations')
      .where('id', params.id)
      .where((query) =>
        query.where('challenger_student_id', student.id).orWhere('opponent_student_id', student.id)
      )
      .first()

    if (!challenge) return response.notFound('Challenge not found')

    response.header('Cache-Control', 'private, no-store, no-cache, must-revalidate')

    const attempts = await db
      .from('challenge_attempts as attempts')
      .join('students', 'students.id', 'attempts.student_id')
      .where('attempts.challenge_id', challenge.id)
      .select(
        'attempts.student_id as studentId',
        'attempts.score',
        'students.full_name as studentName'
      )
    const myAttempt = attempts.find((attempt) => attempt.studentId === student.id)
    const opponentAttempt = attempts.find((attempt) => attempt.studentId !== student.id)
    const isSolo = challenge.challenger_student_id === challenge.opponent_student_id
    const allPlayersFinished =
      challenge.status === 'completed' && attempts.length === (isSolo ? 1 : 2)
    if (allPlayersFinished) await this.markChallengeResultSeen(challenge.id, student.id)
    let winnerStudentId: number | null = null

    if (allPlayersFinished && myAttempt && opponentAttempt) {
      if (myAttempt.score > opponentAttempt.score) winnerStudentId = myAttempt.studentId
      if (opponentAttempt.score > myAttempt.score) winnerStudentId = opponentAttempt.studentId
    }

    const snapshot = JSON.parse(challenge.challenge_data) as { rounds: { answer: string }[] }

    return response.json({
      status: challenge.status,
      isSolo,
      allPlayersFinished,
      myAttempt: myAttempt ? { score: myAttempt.score } : null,
      opponentAttempt: opponentAttempt
        ? { score: opponentAttempt.score, studentName: opponentAttempt.studentName }
        : null,
      winnerStudentId,
      lexMessage:
        allPlayersFinished && myAttempt && (opponentAttempt || isSolo)
          ? this.getLexMessage(
              challenge.game_type as ChallengeGameType,
              myAttempt.score,
              opponentAttempt?.score ?? null,
              snapshot.rounds.length,
              isSolo
            )
          : null,
      answerKey: allPlayersFinished
        ? snapshot.rounds.map((round, index) => ({ answer: round.answer, number: index + 1 }))
        : [],
    })
  }

  private getLexMessage(
    gameType: ChallengeGameType,
    myScore: number,
    opponentScore: number | null,
    totalRounds: number,
    isSolo = false
  ) {
    if (isSolo) {
      if (myScore === totalRounds) {
        if (gameType === 'riddle_duel') return 'A perfect run! The Sphinx and I are both impressed.'
        if (gameType === 'crossword_duel')
          return 'A perfect run! You filled every space in the grid.'
        if (gameType === 'word_search_duel')
          return 'You found every hidden word. The grid never stood a chance!'
        return 'A perfect run! You unscrambled every word.'
      }
      if (myScore >= Math.ceil(totalRounds * 0.6))
        return 'Nicely done. A little practice goes a long way.'
      return 'Every round is practice. Fancy another try?'
    }
    if (gameType === 'word_search_duel') {
      if (opponentScore === null)
        return 'Your word hunt is complete. Let’s see how many your opponent can find.'
      if (myScore === opponentScore) return 'A tie! You both have a sharp eye for hidden words.'
      return myScore > opponentScore
        ? 'You spotted more hidden words this time. Nicely done!'
        : 'Your opponent spotted more words this time. The next grid could be yours.'
    }
    if (gameType === 'crossword_duel') {
      if (opponentScore === null)
        return 'Your grid is filled. Let’s see how many words your classmate found.'
      if (myScore === opponentScore) return 'A draw! The grid kept both of you equally busy.'
      if (myScore > opponentScore) {
        return myScore >= Math.ceil(totalRounds * 0.8)
          ? 'You found your way through that grid like a true word wizard.'
          : 'You found more words this time. The grid was on your side!'
      }
      return 'Your classmate found more words this round. The next grid is yours.'
    }

    if (gameType === 'riddle_duel') {
      if (opponentScore === null)
        return 'Your answers are in. Let’s see if your classmate can outwit the Sphinx.'
      if (myScore === opponentScore)
        return 'Two minds, equally sharp. I wonder what the Sphinx makes of that.'
      if (myScore > opponentScore) {
        if (myScore >= Math.ceil(totalRounds * 0.8)) {
          return 'Careful. At this rate, the Sphinx might start asking you for answers.'
        }
        return 'I think your opponent probably thought Zeus himself had joined the game.'
      }
      return 'Even the wisest minds have been defeated by a riddle. There’s always another trial.'
    }

    if (opponentScore === null) {
      return 'Nice work getting your answers in. While your classmate finishes, let’s learn something new.'
    }
    if (myScore > opponentScore) {
      return 'A friend once told me he wanted to join the Immortals—the members of the French Academy. I can’t promise eternal life, but after that win, you might be immortal in your opponent’s memory!'
    }
    if (myScore === opponentScore) {
      return 'A tie! You both did well. Let’s add one more useful word to your English.'
    }
    return 'Every challenge teaches you something. One new word can make the next round easier.'
  }

  private async markChallengeResultSeen(challengeId: number, studentId: number) {
    await db
      .from('challenge_attempts')
      .where('challenge_id', challengeId)
      .where('student_id', studentId)
      .whereNull('result_notified_at')
      .update({ result_notified_at: DateTime.now().toSQL()! })
  }

  async accept({ auth, params, response, session }: HttpContext) {
    const user = auth.user as User
    const challenge = await db
      .from('challenge_invitations')
      .where('id', params.id)
      .where('opponent_student_id', user.studentId!)
      .where('status', 'pending')
      .first()

    if (!challenge) {
      session.flash('error', 'This invitation is no longer available.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    await db
      .from('challenge_invitations')
      .where('id', challenge.id)
      .update({ status: 'accepted', accepted_at: DateTime.now().toSQL()! })

    session.flash('success', 'Challenge accepted. Let the duel begin!')
    return response.redirect().toRoute('learner.challenges.show', { id: challenge.id })
  }

  async decline({ auth, params, response, session }: HttpContext) {
    const user = auth.user as User
    const challenge = await db
      .from('challenge_invitations')
      .where('id', params.id)
      .where('opponent_student_id', user.studentId!)
      .where('status', 'pending')
      .first()

    if (!challenge) {
      session.flash('error', 'This invitation is no longer available.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    await db
      .from('challenge_invitations')
      .where('id', challenge.id)
      .update({ status: 'declined', declined_at: DateTime.now().toSQL()! })

    session.flash('success', 'Challenge invitation declined.')
    return response.redirect().toRoute('learner.challenges.index')
  }

  async submit({ auth, params, request, response, session }: HttpContext) {
    const user = auth.user as User
    const challenge = await db
      .from('challenge_invitations')
      .where('id', params.id)
      .where('status', 'accepted')
      .where((query) =>
        query
          .where('challenger_student_id', user.studentId!)
          .orWhere('opponent_student_id', user.studentId!)
      )
      .first()

    if (!challenge) {
      session.flash('error', 'This challenge is not ready for answers.')
      return response.redirect().toRoute('learner.challenges.index')
    }

    const existingAttempt = await db
      .from('challenge_attempts')
      .where('challenge_id', challenge.id)
      .where('student_id', user.studentId!)
      .first()

    if (existingAttempt) {
      session.flash('error', 'You have already completed this challenge.')
      return response.redirect().toRoute('learner.challenges.show', { id: challenge.id })
    }

    const { answers: submittedAnswers = [] } = await request.validateUsing(submitChallengeValidator)
    const snapshot = JSON.parse(challenge.challenge_data) as NonNullable<
      ReturnType<typeof createChallengeSnapshot>
    >

    if (submittedAnswers.length > snapshot.rounds.length) {
      session.flash('error', 'This submission contains more answers than the challenge has rounds.')
      return response.redirect().toRoute('learner.challenges.show', { id: challenge.id })
    }

    const answers = Array.from(
      { length: snapshot.rounds.length },
      (_, index) => submittedAnswers[index] ?? ''
    )
    const score = scoreChallenge(
      challenge.challenge_data,
      answers,
      challenge.game_type as ChallengeGameType
    )
    const now = DateTime.now().toSQL()!

    await db.table('challenge_attempts').insert({
      challenge_id: challenge.id,
      student_id: user.studentId!,
      score,
      answers: JSON.stringify(answers),
      completed_at: now,
      created_at: now,
    })

    const attemptCount = await db
      .from('challenge_attempts')
      .where('challenge_id', challenge.id)
      .count('* as count')

    const isSolo = challenge.challenger_student_id === challenge.opponent_student_id
    if (Number(attemptCount[0]?.count ?? 0) >= (isSolo ? 1 : 2)) {
      await db
        .from('challenge_invitations')
        .where('id', challenge.id)
        .update({ status: 'completed', completed_at: now })
      await this.markChallengeResultSeen(challenge.id, Number(user.studentId))
    }

    session.flash(
      'success',
      isSolo
        ? 'Solo practice complete. See how you did!'
        : 'Your answers are in! Check back when your opponent has played.'
    )
    return response.redirect().toRoute('learner.challenges.show', { id: challenge.id })
  }
}
