import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'

export default class GamesController {
  async index({ view }: HttpContext) {
    const cutoff = DateTime.now().minus({ days: 30 }).toSQL()!
    const studentActivity = () =>
      db
        .from('students')
        .join('users as accounts', 'accounts.student_id', 'students.id')
        .leftJoin('challenge_invitations as challenges', function () {
          this.on(function () {
            this.on('challenges.challenger_student_id', '=', 'students.id').orOn(
              'challenges.opponent_student_id',
              '=',
              'students.id'
            )
          })
            .andOnVal('challenges.status', '=', 'completed')
            .andOnVal('challenges.completed_at', '>=', cutoff)
        })
        .leftJoin('challenge_attempts as attempts', function () {
          this.on('attempts.challenge_id', '=', 'challenges.id').andOn(
            'attempts.student_id',
            '=',
            'students.id'
          )
        })
        .where('accounts.role', 'student')
        .whereNull('accounts.archived_at')
        .whereNull('students.archived_at')
        .groupBy('students.id', 'students.full_name')
        .select('students.id', 'students.full_name as full_name')
        .countDistinct('challenges.id as games_played')
        .max('attempts.score as best_score')

    const [
      completedCountResult,
      activeCountResult,
      studentCountResult,
      participatingStudentCountResult,
      mostActiveRows,
      topScoreRows,
      lowActivityRows,
    ] = await Promise.all([
        db
          .from('challenge_invitations')
          .where('status', 'completed')
          .where('completed_at', '>=', cutoff)
          .count('* as count'),
        db
          .from('challenge_invitations')
          .whereIn('status', ['pending', 'accepted'])
          .count('* as count'),
        db
          .from('students')
          .join('users as accounts', 'accounts.student_id', 'students.id')
          .where('accounts.role', 'student')
          .whereNull('accounts.archived_at')
          .whereNull('students.archived_at')
          .countDistinct('students.id as count'),
        db
          .from('challenge_attempts as attempts')
          .join('challenge_invitations as challenges', 'challenges.id', 'attempts.challenge_id')
          .join('students', 'students.id', 'attempts.student_id')
          .join('users as accounts', 'accounts.student_id', 'students.id')
          .where('challenges.status', 'completed')
          .where('challenges.completed_at', '>=', cutoff)
          .where('accounts.role', 'student')
          .whereNull('accounts.archived_at')
          .whereNull('students.archived_at')
          .countDistinct('students.id as count'),
        studentActivity()
          .havingRaw('COUNT(DISTINCT "challenges"."id") > 0')
          .orderBy('games_played', 'desc')
          .orderBy('students.full_name', 'asc')
          .limit(5),
        studentActivity()
          .havingRaw('MAX("attempts"."score") IS NOT NULL')
          .orderBy('best_score', 'desc')
          .orderBy('games_played', 'desc')
          .orderBy('students.full_name', 'asc')
          .limit(5),
        studentActivity()
          .havingRaw('COUNT(DISTINCT "challenges"."id") <= 1')
          .orderBy('games_played', 'asc')
          .orderBy('students.full_name', 'asc')
          .limit(5),
      ])

    const completedCount = Number(completedCountResult[0]?.count ?? 0)
    const activeCount = Number(activeCountResult[0]?.count ?? 0)
    const studentCount = Number(studentCountResult[0]?.count ?? 0)
    const participatingStudentCount = Number(
      participatingStudentCountResult[0]?.count ?? 0
    )
    const mostActive = mostActiveRows.map((student, index) => ({
      ...student,
      rank: index + 1,
      gamesPlayed: Number(student.games_played),
    }))
    const topScores = topScoreRows.map((student, index) => ({
      ...student,
      rank: index + 1,
      gamesPlayed: Number(student.games_played),
      bestScore: Number(student.best_score),
    }))
    const lowActivity = lowActivityRows.map((student) => ({
      ...student,
      gamesPlayed: Number(student.games_played),
    }))
    const mostActiveMaximum = Math.max(...mostActive.map((student) => student.gamesPlayed), 1)

    return view.render('pages/dashboard/games', {
      completedCount,
      activeCount,
      studentCount,
      participatingStudentCount,
      participationPercent: studentCount ? Math.round((participatingStudentCount / studentCount) * 100) : 0,
      mostActive: mostActive.map((student) => ({
        ...student,
        activityPercent: Math.max(Math.round((student.gamesPlayed / mostActiveMaximum) * 100), 8),
      })),
      topScores,
      lowActivity,
    })
  }
}
