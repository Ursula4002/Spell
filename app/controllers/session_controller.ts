import User from '#models/user'
import Student from '#models/student'
import { loginValidator } from '#validators/user'
import { errors } from '@adonisjs/auth'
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
    const { email: submittedEmail, password } = await request.validateUsing(loginValidator)
    const email = submittedEmail.trim().toLowerCase()
    let user: User

    try {
      user = await User.verifyCredentials(email, password)
    } catch (error) {
      if (error instanceof errors.E_INVALID_CREDENTIALS) {
        session.flash('error', 'The email address or password is incorrect. Please try again.')
        return response.redirect().toRoute('session.create')
      }

      throw error
    }

    if (user.archivedAt) {
      session.flash('error', 'This account is archived. Contact the owner to restore access.')
      return response.redirect().toRoute('session.create')
    }

    if (user.role === 'student') {
      const student = user.studentId ? await Student.find(user.studentId) : null
      if (!student || student.archivedAt) {
        session.flash('error', 'This student account is currently inactive. Contact your teacher.')
        return response.redirect().toRoute('session.create')
      }
    }

    await auth.use('web').login(user)

    if (user.mustChangePassword) {
      const firstName = user.fullName?.trim().split(/\s+/)[0] || 'there'
      session.flash('authWelcome', `Welcome, ${firstName}! Choose a password that is yours, then we can start learning.`)
      session.flash('authStage', 'first-login')
      session.flash('lexMessage', `Welcome to Spell, ${firstName}! Let’s set your own password before the adventure begins.`)
      return response.redirect().toRoute('account.password.edit')
    }

    const firstName = user.fullName?.trim().split(/\s+/)[0] || 'there'
    session.flash('authWelcome', `Welcome back, ${firstName}! Ready for another English adventure?`)
    session.flash('authStage', 'signed-in')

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
