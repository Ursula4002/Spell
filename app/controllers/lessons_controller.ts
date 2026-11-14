import { CourseSchema as Course, LessonSchema as Lesson } from '#database/schema'
import { createLessonValidator } from '#validators/lesson'
import type { HttpContext } from '@adonisjs/core/http'

Course.table = 'courses'
Lesson.table = 'lessons'

export default class LessonsController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.courseId)
      .firstOrFail()
    const lessons = await Lesson.query().where('courseId', course.id).count('* as count')
    const { title, estimatedMinutes } = await request.validateUsing(createLessonValidator)

    await Lesson.create({
      courseId: course.id,
      title,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
      sortOrder: Number(lessons[0]?.$extras.count ?? 0),
    })

    session.flash('success', 'Lesson added successfully')
    return response.redirect().toRoute('courses.show', { id: course.id })
  }
}
