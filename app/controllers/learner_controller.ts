import Student from '#models/student'
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class LearnerController {
  async index({ auth, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()

    return view.render('pages/learner/home', { student })
  }
}
