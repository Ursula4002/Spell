import Student from '#models/student'
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

import {
  CourseSchema as Course,
  LessonContentBlockSchema as LessonContentBlock,
  LessonSchema as Lesson,
} from '#database/schema'
import {
  challengeGameNames,
  type ChallengeGameType,
} from '#services/challenge_games'
import { DateTime } from 'luxon'

Course.table = 'courses'
Lesson.table = 'lessons'
LessonContentBlock.table = 'lesson_content_blocks'

export default class LearnerController {
  async index({ auth, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()

    const courseRows = await db
      .from('courses')
      .leftJoin('users as authors', 'authors.id', 'courses.teacher_id')
      .select(
        'courses.id',
        'courses.title',
        'courses.description',
        'courses.estimated_minutes as estimatedMinutes',
        'courses.created_at as createdAt',
        'authors.full_name as authorName'
      )
      .orderBy('courses.created_at', 'desc')
    const courses = courseRows.map((course) => ({
      ...course,
      createdAt: new Date(course.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    }))
    const pendingChallenges = await db
      .from('challenge_invitations')
      .where('opponent_student_id', student.id)
      .where('status', 'pending')
      .count('* as count')

    const newInvitations = await db
      .from('challenge_invitations as challenges')
      .join('students as challengers', 'challengers.id', 'challenges.challenger_student_id')
      .where('challenges.opponent_student_id', student.id)
      .where('challenges.status', 'pending')
      .whereNull('challenges.recipient_notified_at')
      .select('challenges.id', 'challenges.game_type as gameType', 'challengers.full_name as challengerName')
      .orderBy('challenges.created_at', 'asc')

    let challengeInvitationMessage: string | null = null
    if (newInvitations.length) {
      const now = DateTime.now().toSQL()!
      await db
        .from('challenge_invitations')
        .whereIn(
          'id',
          newInvitations.map((invitation) => invitation.id)
        )
        .update({ recipient_notified_at: now })

      const firstInvitation = newInvitations[0]
      const gameName = challengeGameNames[firstInvitation.gameType as ChallengeGameType]
      const extraCount = newInvitations.length - 1
      challengeInvitationMessage = `${firstInvitation.challengerName} invited you to a ${gameName}${extraCount ? ` and ${extraCount} more` : ''}.`
    }

    const completedResultNotifications = await db
      .from('challenge_attempts as my_attempt')
      .join('challenge_attempts as opponent_attempt', function () {
        this.on('opponent_attempt.challenge_id', '=', 'my_attempt.challenge_id').andOn(
          'opponent_attempt.student_id',
          '<>',
          'my_attempt.student_id'
        )
      })
      .join('challenge_invitations as challenges', 'challenges.id', 'my_attempt.challenge_id')
      .join('students as opponents', 'opponents.id', 'opponent_attempt.student_id')
      .where('my_attempt.student_id', student.id)
      .whereNull('my_attempt.result_notified_at')
      .where('challenges.status', 'completed')
      .where('challenges.completed_at', '>=', DateTime.now().minus({ days: 30 }).toSQL()!)
      .select(
        'my_attempt.id as attemptId',
        'challenges.id as challengeId',
        'challenges.game_type as gameType',
        'opponents.full_name as opponentName'
      )
      .orderBy('challenges.completed_at', 'desc')

    let challengeResultMessage: {
      challengeId: number
      message: string
    } | null = null

    if (completedResultNotifications.length) {
      const now = DateTime.now().toSQL()!
      const notifiedAttempts = await db
        .from('challenge_attempts')
        .whereIn(
          'id',
          completedResultNotifications.map((notification) => notification.attemptId)
        )
        .whereNull('result_notified_at')
        .update({ result_notified_at: now })
        .returning('id')

      const notifiedAttemptIds = new Set(notifiedAttempts.map((attempt) => Number(attempt.id)))
      const newlyNotifiedResults = completedResultNotifications.filter((notification) =>
        notifiedAttemptIds.has(Number(notification.attemptId))
      )

      if (newlyNotifiedResults.length) {
        const latestResult = newlyNotifiedResults[0]
        const gameName = challengeGameNames[latestResult.gameType as ChallengeGameType]
        const extraCount = newlyNotifiedResults.length - 1
        challengeResultMessage = {
          challengeId: latestResult.challengeId,
          message: `${latestResult.opponentName} finished your ${gameName}. Your score is ready${extraCount ? `, along with ${extraCount} more result${extraCount === 1 ? '' : 's'}` : ''}.`,
        }
      }
    }

    return view.render('pages/learner/home', {
      student,
      courses,
      challengeInvitationMessage,
      challengeResultMessage,
      pendingChallengeCount: Number(pendingChallenges[0]?.count ?? 0),
    })
  }

  async showCourse({ auth, params, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const course = await Course.query().where('id', params.id).firstOrFail()
    const author = await User.query().where('id', course.teacherId).select('fullName').first()
    const lessons = await Lesson.query().where('courseId', course.id).orderBy('sortOrder', 'asc')
    const lessonIds = lessons.map((lesson) => lesson.id)
    const blocks = lessonIds.length
      ? await LessonContentBlock.query()
          .whereIn('lessonId', lessonIds)
          .orderBy('sortOrder', 'asc')
      : []
    const lessonsWithBlocks = lessons.map((lesson) => ({
      lesson,
      blocks: blocks
        .filter((block) => block.lessonId === lesson.id)
        .map((block) => ({ block, data: JSON.parse(block.content) })),
    }))
    const learningOutcomes = (course.learningOutcomes || '')
      .split('\n')
      .map((outcome) => outcome.trim())
      .filter(Boolean)

    return view.render('pages/learner/course', {
      student,
      course,
      authorName: author?.fullName,
      lessons: lessonsWithBlocks,
      learningOutcomes,
      videoCount: blocks.filter((block) => block.type === 'video').length,
    })
  }
}
