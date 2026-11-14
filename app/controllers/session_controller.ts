import User from '#models/user'
import Student from '#models/student'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'

/**
 * SessionController handles user authentication and session management.
 * It provides methods for displaying the login page, authenticating users,
 * and logging out.
 */
export default class SessionController {
  /**
   * Display the login page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/login')
  }

  /**
   * Authenticate user credentials and create a new session
   */
  async store({ request, auth, response, session }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password)

    if (user.role === 'student') {
      const student = user.studentId ? await Student.find(user.studentId) : null
      if (!student || student.archivedAt) {
        session.flash('error', 'This student account is currently inactive. Contact your teacher.')
        return response.redirect().toRoute('session.create')
      }
    }

    await auth.use('web').login(user)

    if (user.mustChangePassword) {
      return response.redirect().toRoute('account.password.edit')
    }

    if (user.role === 'student') {
      return response.redirect().toRoute('learner.dashboard')
    }

    return response.redirect().toRoute('dashboard')
  }

  /**
   * Log out the current user and destroy their session
   */
  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.redirect().toRoute('session.create')
  }
}
