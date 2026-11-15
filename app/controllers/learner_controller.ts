import Student from '#models/student'
import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

import {
  CourseSchema as Course,
  LessonContentBlockSchema as LessonContentBlock,
  LessonSchema as Lesson,
} from '#database/schema'

Course.table = 'courses'
Lesson.table = 'lessons'
LessonContentBlock.table = 'lesson_content_blocks'

export default class LearnerController {
  async index({ auth, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()

    const courseRows = await db
      .from('courses')
      .leftJoin('users as authors', 'authors.id', 'courses.teacher_id')
      .select(
        'courses.id',
        'courses.title',
        'courses.description',
        'courses.estimated_minutes as estimatedMinutes',
        'courses.created_at as createdAt',
        'authors.full_name as authorName'
      )
      .orderBy('courses.created_at', 'desc')
    const courses = courseRows.map((course) => ({
      ...course,
      createdAt: new Date(course.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    }))

    return view.render('pages/learner/home', { student, courses })
  }

  async showCourse({ auth, params, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const course = await Course.query().where('id', params.id).firstOrFail()
    const author = await User.query().where('id', course.teacherId).select('fullName').first()
    const lessons = await Lesson.query().where('courseId', course.id).orderBy('sortOrder', 'asc')
    const lessonIds = lessons.map((lesson) => lesson.id)
    const blocks = lessonIds.length
      ? await LessonContentBlock.query()
          .whereIn('lessonId', lessonIds)
          .orderBy('sortOrder', 'asc')
      : []
    const lessonsWithBlocks = lessons.map((lesson) => ({
      lesson,
      blocks: blocks
        .filter((block) => block.lessonId === lesson.id)
        .map((block) => ({ block, data: JSON.parse(block.content) })),
    }))
    const learningOutcomes = (course.learningOutcomes || '')
      .split('\n')
      .map((outcome) => outcome.trim())
      .filter(Boolean)

    return view.render('pages/learner/course', {
      student,
      course,
      authorName: author?.fullName,
      lessons: lessonsWithBlocks,
      learningOutcomes,
      videoCount: blocks.filter((block) => block.type === 'video').length,
    })
  }
}
