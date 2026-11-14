import Student from '#models/student'
import User from '#models/user'
import { createStudentValidator } from '#validators/student'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { randomBytes } from 'node:crypto'

export default class StudentsController {
  async index({ auth, request, view }: HttpContext) {
    const isArchived = request.qs().view === 'archived'
    const query = Student.query().where('teacherId', auth.user!.id)

    if (isArchived) {
      query.whereNotNull('archivedAt')
    } else {
      query.whereNull('archivedAt')
    }

    const students = await query.orderBy('fullName', 'asc')

    return view.render('pages/dashboard/students', { students, isArchived })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const { fullName, email } = await request.validateUsing(createStudentValidator)

    await Student.create({
      teacherId: auth.user!.id,
      fullName,
      email: email || null,
    })

    session.flash('success', 'Student added successfully')
    return response.redirect().toRoute('students')
  }

  async show({ auth, params, view }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .firstOrFail()

    const studentAccount = await User.query().where('studentId', student.id).first()

    return view.render('pages/dashboard/student', { student, studentAccount })
  }

  async createAccount({ auth, params, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNull('archivedAt')
      .firstOrFail()

    if (!student.email) {
      session.flash('error', 'Add an email address before creating a student account.')
      return response.redirect().toRoute('students.show', { id: student.id })
    }

    const existingAccount = await User.query().where('studentId', student.id).first()
    if (existingAccount) {
      session.flash('error', 'This student already has a login account.')
      return response.redirect().toRoute('students.show', { id: student.id })
    }

    const emailInUse = await User.query().where('email', student.email).first()
    if (emailInUse) {
      session.flash('error', 'This email address is already used by another account.')
      return response.redirect().toRoute('students.show', { id: student.id })
    }

    const temporaryPassword = randomBytes(12).toString('base64url')
    const studentAccount = new User()
    studentAccount.fullName = student.fullName
    studentAccount.email = student.email
    studentAccount.password = temporaryPassword
    studentAccount.role = 'student'
    studentAccount.studentId = student.id
    studentAccount.mustChangePassword = true
    await studentAccount.save()

    session.flash('success', 'Student account created. Share the temporary password with the student.')
    session.flash('temporaryPassword', temporaryPassword)
    return response.redirect().toRoute('students.show', { id: student.id })
  }

  async resetAccountPassword({ auth, params, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNull('archivedAt')
      .firstOrFail()
    const studentAccount = await User.query().where('studentId', student.id).first()

    if (!studentAccount) {
      session.flash('error', 'Create a student login account before resetting its password.')
      return response.redirect().toRoute('students.show', { id: student.id })
    }

    const temporaryPassword = randomBytes(12).toString('base64url')
    studentAccount.password = temporaryPassword
    studentAccount.mustChangePassword = true
    await studentAccount.save()

    session.flash('success', 'A new temporary password has been created.')
    session.flash('temporaryPassword', temporaryPassword)
    return response.redirect().toRoute('students.show', { id: student.id })
  }

  async update({ auth, params, request, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNull('archivedAt')
      .firstOrFail()
    const { fullName, email } = await request.validateUsing(createStudentValidator)
    const studentAccount = await User.query().where('studentId', student.id).first()

    if (studentAccount && !email) {
      session.flash('error', 'A student account requires an email address.')
      return response.redirect().toRoute('students.show', { id: student.id })
    }

    if (studentAccount) {
      const emailInUse = await User.query()
        .where('email', email!)
        .whereNot('id', studentAccount.id)
        .first()

      if (emailInUse) {
        session.flash('error', 'This email address is already used by another account.')
        return response.redirect().toRoute('students.show', { id: student.id })
      }

      studentAccount.merge({ fullName, email: email! })
      await studentAccount.save()
    }

    student.merge({ fullName, email: email || null })
    await student.save()

    session.flash('success', 'Student profile updated successfully')
    return response.redirect().toRoute('students.show', { id: student.id })
  }

  async archive({ auth, params, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNull('archivedAt')
      .firstOrFail()

    student.archivedAt = DateTime.now()
    await student.save()

    session.flash('success', 'Student archived. You can restore them later.')
    return response.redirect().toRoute('students')
  }

  async restore({ auth, params, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNotNull('archivedAt')
      .firstOrFail()

    student.archivedAt = null
    await student.save()

    session.flash('success', 'Student restored successfully')
    return response.redirect().toRoute('students.show', { id: student.id })
  }

  async destroy({ auth, params, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .firstOrFail()

    await student.delete()

    session.flash('success', 'Student deleted successfully')
    return response.redirect().toRoute('students')
  }
}
