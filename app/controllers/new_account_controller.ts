import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'

/**
 * NewAccountController handles user registration.
 * It provides methods for displaying the signup page and creating
 * new user accounts.
 */
export default class NewAccountController {
  /**
   * Display the signup page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/signup')
  }

  /**
   * Create a new user account and authenticate the user
   */
  async store({ request, response, auth }: HttpContext) {
    const { fullName, email, password } = await request.validateUsing(signupValidator)
    const user = new User()
    user.fullName = fullName
    user.email = email
    user.password = password
    user.role = 'teacher'
    user.studentId = null
    user.mustChangePassword = false
    await user.save()

    await auth.use('web').login(user)
    response.redirect().toRoute('dashboard')
  }
}
