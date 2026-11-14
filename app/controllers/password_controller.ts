import User from '#models/user'
import { changePasswordValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class PasswordController {
  async edit({ view }: HttpContext) {
    return view.render('pages/auth/change_password')
  }

  async update({ auth, request, response, session }: HttpContext) {
    const { password } = await request.validateUsing(changePasswordValidator)
    const user = auth.user as User

    user.password = password
    user.mustChangePassword = false
    await user.save()

    session.flash('success', 'Your password has been updated.')
    return response
      .redirect()
      .toRoute(user.role === 'student' ? 'learner.dashboard' : 'dashboard')
  }
}
