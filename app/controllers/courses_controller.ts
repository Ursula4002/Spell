import Course from '#models/course'
import { createCourseValidator } from '#validators/course'
import type { HttpContext } from '@adonisjs/core/http'

export default class CoursesController {
  async index({ auth, view }: HttpContext) {
    const courses = await Course.query()
      .where('teacherId', auth.user!.id)
      .orderBy('createdAt', 'desc')

    return view.render('pages/dashboard/courses', { courses })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const { title, description } = await request.validateUsing(createCourseValidator)

    await Course.create({
      teacherId: auth.user!.id,
      title,
      description: description || null,
    })

    session.flash('success', 'Course created successfully')
    return response.redirect().toRoute('courses')
  }
}
