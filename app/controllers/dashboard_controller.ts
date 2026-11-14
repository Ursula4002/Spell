import Student from '#models/student'
import { CourseSchema as Course } from '#database/schema'
import type { HttpContext } from '@adonisjs/core/http'

Course.table = 'courses'

export default class DashboardController {
  async index({ auth, view }: HttpContext) {
    const teacherId = auth.user!.id
    const [studentCountResult, courseCountResult, recentStudents] = await Promise.all([
      Student.query().where('teacherId', teacherId).whereNull('archivedAt').count('* as count'),
      Course.query().where('teacherId', teacherId).count('* as count'),
      Student.query()
        .where('teacherId', teacherId)
        .whereNull('archivedAt')
        .orderBy('createdAt', 'desc')
        .limit(5),
    ])

    const studentCount = Number(studentCountResult[0]?.$extras.count ?? 0)
    const courseCount = Number(courseCountResult[0]?.$extras.count ?? 0)

    return view.render('pages/dashboard', { studentCount, courseCount, recentStudents })
  }
}
