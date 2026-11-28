import { BaseCommand, flags } from '@adonisjs/core/ace'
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

  @flags.boolean({ description: 'Read the initial owner details from environment variables' })
  declare nonInteractive: boolean

  async run() {
    const { default: User } = await import('#models/user')
    const existingOwner = await User.query().where('isOwner', true).select('email').first()

    if (existingOwner) {
      if (this.nonInteractive) {
        this.logger.info('An owner account already exists. Initial account creation was skipped.')
        return
      }

      this.logger.error(`An owner account already exists (${existingOwner.email}).`)
      this.exitCode = 1
      return
    }

    let fullName: string
    let email: string
    let password: string

    if (this.nonInteractive) {
      fullName = process.env.INITIAL_OWNER_FULL_NAME?.trim() ?? ''
      email = process.env.INITIAL_OWNER_EMAIL?.trim().toLowerCase() ?? ''
      password = process.env.INITIAL_OWNER_PASSWORD ?? ''

      if (fullName.length < 2 || fullName.length > 120) {
        this.logger.error('INITIAL_OWNER_FULL_NAME must contain between 2 and 120 characters.')
        this.exitCode = 1
        return
      }
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.logger.error('INITIAL_OWNER_EMAIL must be a valid email address.')
        this.exitCode = 1
        return
      }
      if (password.length < 8 || password.length > 32) {
        this.logger.error('INITIAL_OWNER_PASSWORD must contain between 8 and 32 characters.')
        this.exitCode = 1
        return
      }
    } else {
      fullName = await this.prompt.ask('Teacher full name', {
        validate(value) {
          return value.trim().length >= 2 || 'Enter a name with at least 2 characters.'
        },
      })
      email = (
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
      password = await this.prompt.secure('Password (8–32 characters)', {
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
    }

    const existingAccount = await User.query()
      .whereRaw('LOWER(email) = ?', [email])
      .select('id')
      .first()
    if (existingAccount) {
      this.logger.error('An account already uses this email address.')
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
