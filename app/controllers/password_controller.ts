import User from '#models/user'
import { changePasswordValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class PasswordController {
  async edit({ view }: HttpContext) {
    return view.render('pages/auth/change_password', {
      showLexIntro: true,
    })
  }

  async update({ auth, request, response, session }: HttpContext) {
    const { password } = await request.validateUsing(changePasswordValidator)
    const user = auth.user as User

    user.password = password
    user.mustChangePassword = false
    await user.save()

    const firstName = user.fullName?.trim().split(/\s+/)[0] || 'there'
    session.flash(
      'authWelcome',
      `Your new password is ready, ${firstName}! Let’s keep learning.`
    )
    session.flash('authStage', 'password-changed')
    return response
      .redirect()
      .toRoute(user.role === 'student' ? 'learner.dashboard' : 'dashboard')
  }
}
