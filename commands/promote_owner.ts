import User from '#models/user'
import { args, BaseCommand } from '@adonisjs/core/ace'

export default class PromoteOwner extends BaseCommand {
  static commandName = 'users:promote-owner'
  static description = 'Promote an existing teacher account to account owner'
  static options = {
    startApp: true,
  }

  @args.string({ description: 'Email address of the existing teacher account' })
  declare email: string

  async run() {
    const email = this.email.trim().toLowerCase()
    const existingOwner = await User.query().where('isOwner', true).first()

    if (existingOwner) {
      if (existingOwner.email === email) {
        this.logger.info('This account is already the owner.')
        return
      }

      this.logger.error('An owner account already exists. Promotion was not changed.')
      this.exitCode = 1
      return
    }

    const teacher = await User.query().where('email', email).where('role', 'teacher').first()
    if (!teacher) {
      this.logger.error('No teacher account was found with that email address.')
      this.exitCode = 1
      return
    }

    teacher.isOwner = true
    await teacher.save()
    this.logger.info(`Promoted ${email} to account owner.`)
  }
}
