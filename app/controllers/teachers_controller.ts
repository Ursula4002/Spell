import User from '#models/user'
import Student from '#models/student'
import { CourseSchema as Course } from '#database/schema'
import { createTeacherValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'

Course.table = 'courses'

export default class TeachersController {
  async index({ view, session, request }: HttpContext) {
    const isArchived = request.qs().view === 'archived'
    const query = User.query().where('role', 'teacher').where('isOwner', false)

    if (isArchived) {
      query.whereNotNull('archivedAt')
    } else {
      query.whereNull('archivedAt')
    }

    const teachers = await query
      .orderBy('fullName', 'asc')
    const temporaryPassword = session.flashMessages.get('temporaryPassword')

    return view.render('pages/dashboard/teachers', { teachers, temporaryPassword, isArchived })
  }

  async show({ params, view, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .firstOrFail()
    const [studentsResult, coursesResult] = await Promise.all([
      Student.query().where('teacherId', teacher.id).count('* as count'),
      Course.query().where('teacherId', teacher.id).count('* as count'),
    ])

    return view.render('pages/dashboard/teacher', {
      teacher,
      isArchived: Boolean(teacher.archivedAt),
      studentCount: Number(studentsResult[0]?.$extras.count ?? 0),
      courseCount: Number(coursesResult[0]?.$extras.count ?? 0),
      temporaryPassword: session.flashMessages.get('temporaryPassword'),
    })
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

  async update({ params, request, response, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .firstOrFail()
    const { fullName, email: rawEmail } = await request.validateUsing(createTeacherValidator)
    const email = rawEmail.trim().toLowerCase()
    const existingAccount = await User.query()
      .whereRaw('LOWER(email) = ?', [email])
      .whereNot('id', teacher.id)
      .first()

    if (existingAccount) {
      session.flash('error', 'This email address is already used by another account.')
      return response.redirect().toRoute('teachers.show', { id: teacher.id })
    }

    teacher.merge({ fullName, email })
    await teacher.save()

    session.flash('success', 'Teacher profile updated successfully.')
    return response.redirect().toRoute('teachers.show', { id: teacher.id })
  }

  async resetAccountPassword({ params, response, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .whereNull('archivedAt')
      .firstOrFail()
    const temporaryPassword = randomBytes(12).toString('base64url')

    teacher.password = temporaryPassword
    teacher.mustChangePassword = true
    await teacher.save()

    session.flash('success', 'A new temporary password has been created.')
    session.flash('temporaryPassword', temporaryPassword)
    return response.redirect().toRoute('teachers.show', { id: teacher.id })
  }

  async archive({ params, response, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .whereNull('archivedAt')
      .firstOrFail()

    teacher.archivedAt = DateTime.now()
    await teacher.save()

    session.flash('success', 'Teacher archived. They can no longer sign in, and you can restore the account later.')
    return response.redirect().toRoute('teachers.show', { id: teacher.id })
  }

  async restore({ params, response, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .whereNotNull('archivedAt')
      .firstOrFail()

    teacher.archivedAt = null
    await teacher.save()

    session.flash('success', 'Teacher account restored. They can sign in again.')
    return response.redirect().toRoute('teachers.show', { id: teacher.id })
  }

  async destroy({ params, response, session }: HttpContext) {
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .firstOrFail()

    await teacher.delete()

    session.flash('success', 'Teacher account and its managed students and courses were permanently deleted.')
    return response.redirect().toRoute('teachers')
  }

  async convertToStudent({ auth, params, response, session }: HttpContext) {
    const owner = auth.user as User
    const teacher = await User.query()
      .where('id', params.id)
      .where('role', 'teacher')
      .where('isOwner', false)
      .whereNull('archivedAt')
      .firstOrFail()
    const now = DateTime.now().toJSDate()

    const studentId = await db.transaction(async (trx) => {
      const insertedStudents = await trx
        .table('students')
        .insert({
          teacher_id: owner.id,
          full_name: teacher.fullName || teacher.email.split('@')[0].slice(0, 120),
          email: teacher.email,
          created_at: now,
          updated_at: now,
        })
        .returning('id')
      const newStudentId = Number(insertedStudents[0].id)

      await trx.from('students').where('teacher_id', teacher.id).update({
        teacher_id: owner.id,
        updated_at: now,
      })
      await trx.from('courses').where('teacher_id', teacher.id).update({
        teacher_id: owner.id,
        updated_at: now,
      })
      await trx
        .from('users')
        .where('id', teacher.id)
        .update({ role: 'student', student_id: newStudentId, updated_at: now })

      return newStudentId
    })

    session.flash('success', 'Teacher account converted to a student. Their learners and courses were transferred to your workspace.')
    return response.redirect().toRoute('students.show', { id: studentId })
  }
}
