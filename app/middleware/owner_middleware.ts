import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class OwnerMiddleware {
  async handle({ auth, response, session }: HttpContext, next: NextFn) {
    if (!auth.user?.isOwner) {
      session.flash('error', 'Only the account owner can manage teacher accounts.')
      return response.redirect().toRoute('dashboard')
    }

    return next()
  }
}
