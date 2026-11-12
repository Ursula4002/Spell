import Student from '#models/student'
import type { HttpContext } from '@adonisjs/core/http'

export default class DashboardController {
  async index({ auth, view }: HttpContext) {
    const teacherId = auth.user!.id
    const [studentCountResult, recentStudents] = await Promise.all([
      Student.query().where('teacherId', teacherId).whereNull('archivedAt').count('* as count'),
      Student.query()
        .where('teacherId', teacherId)
        .whereNull('archivedAt')
        .orderBy('createdAt', 'desc')
        .limit(5),
    ])

    const studentCount = Number(studentCountResult[0]?.$extras.count ?? 0)

    return view.render('pages/dashboard', { studentCount, recentStudents })
  }
}
