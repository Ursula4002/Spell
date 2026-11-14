import User from '#models/user'
import { createTeacherValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { randomBytes } from 'node:crypto'

export default class TeachersController {
  async index({ view, session }: HttpContext) {
    const teachers = await User.query().where('role', 'teacher').orderBy('fullName', 'asc')
    const temporaryPassword = session.flashMessages.get('temporaryPassword')

    return view.render('pages/dashboard/teachers', { teachers, temporaryPassword })
  }

  async store({ request, response, session }: HttpContext) {
    const { fullName, email: rawEmail } = await request.validateUsing(createTeacherValidator)
    const email = rawEmail.toLowerCase()
    const existingAccount = await User.query().whereRaw('LOWER(email) = ?', [email]).first()

    if (existingAccount) {
      session.flash('error', 'This email address is already used by another account.')
      return response.redirect().toRoute('teachers')
    }

    const temporaryPassword = randomBytes(12).toString('base64url')
    const teacher = new User()
    teacher.fullName = fullName
    teacher.email = email
    teacher.password = temporaryPassword
    teacher.role = 'teacher'
    teacher.studentId = null
    teacher.mustChangePassword = true
    teacher.isOwner = false
    await teacher.save()

    session.flash('success', 'Teacher account created. Share the temporary password with them.')
    session.flash('temporaryPassword', temporaryPassword)
    return response.redirect().toRoute('teachers')
  }
}
