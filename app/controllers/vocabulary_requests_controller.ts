import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import type User from '#models/user'

export default class VocabularyRequestsController {
  async notifications({ auth }: HttpContext) {
    const user = auth.user as User
    const rows = await db
      .from('vocabulary_requests as requests')
      .leftJoin('users as assigners', 'assigners.id', 'requests.assigned_by_user_id')
      .where('requests.status', 'open')
      .where('requests.assigned_teacher_user_id', user.id)
      .where((query) => query.whereNull('requests.assignment_seen_at').orWhereNull('requests.reminder_seen_at'))
      .select('requests.id', 'requests.assigned_by_user_id as assignedById', 'requests.assignment_seen_at as assignmentSeenAt', 'requests.reminder_seen_at as reminderSeenAt', 'requests.reminded_at as remindedAt', 'assigners.full_name as assignerName')
    const notices = rows.flatMap((row) => [
      ...(!row.assignmentSeenAt ? [{ id: `assigned-${row.id}`, message: `${row.assignerName || 'The account owner'} assigned you a vocabulary request.` }] : []),
      ...(row.remindedAt && !row.reminderSeenAt ? [{ id: `reminder-${row.id}`, message: 'The account owner sent you a reminder about your vocabulary request.' }] : []),
    ])
    if (rows.length) {
      await db.from('vocabulary_requests').whereIn('id', rows.map((row) => row.id)).update({ assignment_seen_at: DateTime.now().toSQL()!, reminder_seen_at: DateTime.now().toSQL()! })
    }
    const count = await db.from('vocabulary_requests').where('status', 'open').where((query) => query.whereNull('assigned_teacher_user_id').orWhere('assigned_teacher_user_id', user.id)).count('* as count')
    return { notices, count: Number(count[0]?.count ?? 0) }
  }

  async index({ auth, view }: HttpContext) {
    const requests = await db
      .from('vocabulary_requests as requests')
      .join('students', 'students.id', 'requests.student_id')
      .where('requests.status', 'open')
      .leftJoin('users as assigned', 'assigned.id', 'requests.assigned_teacher_user_id')
      .leftJoin('users as assigners', 'assigners.id', 'requests.assigned_by_user_id')
      .select('requests.id', 'requests.assigned_teacher_user_id as assignedTeacherId', 'requests.created_at as createdAt', 'requests.reminded_at as remindedAt', 'students.full_name as studentName', 'assigned.full_name as assignedTeacher', 'assigners.full_name as assignerName')
      .orderBy('requests.created_at', 'asc')
    const user = auth.user as User
    const formattedRequests = requests.map((item) => ({
      ...item,
      assignmentLabel: item.assignedTeacherId === user.id ? `Assigned to you by ${item.assignerName || 'the account owner'}` : item.assignedTeacher ? `Assigned to ${item.assignedTeacher}` : 'Open to all teachers',
      createdAt: new Date(item.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
    }))
    const teachers = user.isOwner
      ? await db.from('users').where('role', 'teacher').whereNull('archived_at').select('id', 'full_name as fullName').orderBy('full_name')
      : []
    return view.render('pages/dashboard/vocabulary_requests', { requests: formattedRequests, teachers, isOwner: user.isOwner })
  }

  async assign({ auth, params, request, response, session }: HttpContext) {
    const user = auth.user as User
    if (!user.isOwner) return response.forbidden()
    const teacher = await db.from('users').where('id', request.input('teacherId')).where('role', 'teacher').whereNull('archived_at').first()
    if (!teacher) {
      session.flash('error', 'Choose an active teacher account.')
      return response.redirect().toRoute('vocabulary.requests')
    }
    await db.from('vocabulary_requests').where('id', params.id).where('status', 'open').update({ assigned_teacher_user_id: teacher.id, assigned_by_user_id: user.id, assigned_at: DateTime.now().toSQL()!, assignment_seen_at: null })
    session.flash('success', `Vocabulary request assigned to ${teacher.full_name}.`)
    return response.redirect().toRoute('vocabulary.requests')
  }

  async remind({ auth, params, response, session }: HttpContext) {
    const user = auth.user as User
    if (!user.isOwner) return response.forbidden()
    const requestRow = await db.from('vocabulary_requests').where('id', params.id).where('status', 'open').first()
    if (!requestRow?.assigned_teacher_user_id) {
      session.flash('error', 'Assign this request to a teacher before sending a reminder.')
      return response.redirect().toRoute('vocabulary.requests')
    }
    await db.from('vocabulary_requests').where('id', params.id).update({ reminded_at: DateTime.now().toSQL()!, reminder_seen_at: null })
    session.flash('success', 'A reminder is now visible on the assigned teacher’s dashboard.')
    return response.redirect().toRoute('vocabulary.requests')
  }

  async fulfill({ params, response, session }: HttpContext) {
    await db
      .from('vocabulary_requests')
      .where('id', params.id)
      .where('status', 'open')
      .update({ status: 'fulfilled', fulfilled_at: DateTime.now().toSQL()! })
    session.flash('success', 'Vocabulary request marked as fulfilled.')
    return response.redirect().toRoute('vocabulary.requests')
  }
}
