import Student from '#models/student'
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class LearnerController {
  async index({ auth, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()

    const courseRows = await db
      .from('course_student_assignments as assignments')
      .join('courses', 'courses.id', 'assignments.course_id')
      .where('assignments.student_id', student.id)
      .select(
        'courses.id',
        'courses.title',
        'courses.description',
        'courses.estimated_minutes as estimatedMinutes',
        'assignments.assigned_at as assignedAt'
      )
      .orderBy('assignments.assigned_at', 'desc')
    const courses = courseRows.map((course) => ({
      ...course,
      assignedAt: new Date(course.assignedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    }))

    return view.render('pages/learner/home', { student, courses })
  }
}
