import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import Student from '#models/student'
import User from '#models/user'

export default class RoleMiddleware {
  async handle(
    { auth, response, session }: HttpContext,
    next: NextFn,
    options: { role: 'teacher' | 'student' }
  ) {
    const user = auth.user as User

    if (user.archivedAt) {
      await auth.use('web').logout()
      session.flash('error', 'This account is archived. Contact the owner to restore access.')
      return response.redirect().toRoute('session.create')
    }

    const hasRequiredRole = user.role === options.role || (options.role === 'teacher' && user.isOwner)

    if (!hasRequiredRole) {
      return response
        .redirect()
        .toRoute(options.role === 'teacher' ? 'learner.dashboard' : 'dashboard')
    }

    if (user.role === 'student') {
      const student = user.studentId
        ? await Student.query().where('id', user.studentId).whereNull('archivedAt').first()
        : null

      if (!student) {
        await auth.use('web').logout()
        session.flash('error', 'This student account is currently inactive. Contact your teacher.')
        return response.redirect().toRoute('session.create')
      }
    }

    if (user.mustChangePassword) {
      return response.redirect().toRoute('account.password.edit')
    }

    return next()
  }
}
