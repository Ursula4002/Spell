import Student from '#models/student'
import { createStudentValidator } from '#validators/student'
import type { HttpContext } from '@adonisjs/core/http'

export default class StudentsController {
  async index({ auth, view }: HttpContext) {
    const students = await Student.query()
      .where('teacherId', auth.user!.id)
      .orderBy('fullName', 'asc')

    return view.render('pages/dashboard/students', { students })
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
}
