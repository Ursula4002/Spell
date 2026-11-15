import { BaseCommand } from '@adonisjs/core/ace'
import { HashManager } from '@adonisjs/core/hash'
import app from '@adonisjs/core/services/app'
import hashConfigProvider from '#config/hash'
import { DateTime } from 'luxon'

export default class CreateOwner extends BaseCommand {
  static commandName = 'users:create-owner'
  static description = 'Create the first teacher account and make it the account owner'
  static options = {
    startApp: true,
  }

  async run() {
    const { default: User } = await import('#models/user')
    const existingOwner = await User.query().where('isOwner', true).select('email').first()

    if (existingOwner) {
      this.logger.error(`An owner account already exists (${existingOwner.email}).`)
      this.exitCode = 1
      return
    }

    const fullName = await this.prompt.ask('Teacher full name', {
      validate(value) {
        return value.trim().length >= 2 || 'Enter a name with at least 2 characters.'
      },
    })
    const email = (
      await this.prompt.ask('Teacher email address', {
        validate(value) {
          return (
            (value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) ||
            'Enter a valid email address.'
          )
        },
      })
    )
      .trim()
      .toLowerCase()

    const existingAccount = await User.query()
      .whereRaw('LOWER(email) = ?', [email])
      .select('id')
      .first()
    if (existingAccount) {
      this.logger.error('An account already uses this email address.')
      this.exitCode = 1
      return
    }

    const password = await this.prompt.secure('Password (8–32 characters)', {
      validate(value) {
        return (
          (value.length >= 8 && value.length <= 32) ||
          'The password must contain between 8 and 32 characters.'
        )
      },
    })
    const passwordConfirmation = await this.prompt.secure('Confirm password')

    if (password !== passwordConfirmation) {
      this.logger.error('The passwords do not match. No account was created.')
      this.exitCode = 1
      return
    }

    const hashConfig = await hashConfigProvider.resolver(app)
    const hashedPassword = await new HashManager(hashConfig).make(password)
    const now = DateTime.now().toJSDate()

    await User.query()
      .client.knexQuery()
      .insert({
        full_name: fullName.trim(),
        email,
        password: hashedPassword,
        role: 'teacher',
        student_id: null,
        must_change_password: false,
        is_owner: true,
        created_at: now,
        updated_at: now,
      })
      .into('users')

    this.logger.success(`Owner account created for ${email}. You can now sign in.`)
  }
}
