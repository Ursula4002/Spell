import Student from '#models/student'
import { CourseSchema as Course } from '#database/schema'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

Course.table = 'courses'

export default class DashboardController {
  async index({ auth, view }: HttpContext) {
    const teacherId = auth.user!.id
    const [studentCountResult, courseCountResult, recentStudents, vocabularyRequests] = await Promise.all([
      Student.query().where('teacherId', teacherId).whereNull('archivedAt').count('* as count'),
      Course.query().where('teacherId', teacherId).count('* as count'),
      Student.query()
        .where('teacherId', teacherId)
        .whereNull('archivedAt')
        .orderBy('createdAt', 'desc')
        .limit(5),
      db.from('vocabulary_requests as requests')
          .join('students', 'students.id', 'requests.student_id')
          .where('requests.status', 'open')
          .where((query) => query.whereNull('requests.assigned_teacher_user_id').orWhere('requests.assigned_teacher_user_id', teacherId))
          .select('requests.id', 'requests.created_at as createdAt', 'requests.assigned_at as assignedAt', 'requests.reminded_at as remindedAt', 'students.full_name as studentName')
          .orderBy('requests.reminded_at', 'desc')
          .orderBy('requests.created_at', 'asc'),
    ])

    const studentCount = Number(studentCountResult[0]?.$extras.count ?? 0)
    const courseCount = Number(courseCountResult[0]?.$extras.count ?? 0)

    return view.render('pages/dashboard', { studentCount, courseCount, recentStudents, vocabularyRequests, teacherId })
  }
}
