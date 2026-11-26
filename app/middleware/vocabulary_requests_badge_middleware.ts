import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type User from '#models/user'

export default class VocabularyRequestsBadgeMiddleware {
  async handle({ auth, view }: HttpContext, next: NextFn) {
    const user = auth.user as User
    const result = await db
      .from('vocabulary_requests')
      .where('status', 'open')
      .where((query) =>
        query.whereNull('assigned_teacher_user_id').orWhere('assigned_teacher_user_id', user.id)
      )
      .count('* as count')
    view.share({ vocabularyRequestCount: Number(result[0]?.count ?? 0) })
    return next()
  }
}
