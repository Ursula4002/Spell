import Student from '#models/student'
import { createStudentValidator } from '#validators/student'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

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

    return view.render('pages/dashboard/student', { student })
  }

  async update({ auth, params, request, response, session }: HttpContext) {
    const student = await Student.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .whereNull('archivedAt')
      .firstOrFail()
    const { fullName, email } = await request.validateUsing(createStudentValidator)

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
