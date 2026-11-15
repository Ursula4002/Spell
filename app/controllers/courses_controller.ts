import {
  CourseSchema as Course,
  LessonContentBlockSchema as LessonContentBlock,
  LessonSchema as Lesson,
} from '#database/schema'
import { createCourseValidator } from '#validators/course'
import { assignCourseValidator } from '#validators/course_assignment'
import Student from '#models/student'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'

Course.table = 'courses'
Lesson.table = 'lessons'
LessonContentBlock.table = 'lesson_content_blocks'

export default class CoursesController {
  async index({ auth, view }: HttpContext) {
    const courses = await Course.query()
      .where('teacherId', auth.user!.id)
      .orderBy('createdAt', 'desc')

    return view.render('pages/dashboard/courses', { courses })
  }

  async show({ auth, params, view }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .firstOrFail()

    const [students, assignedRows] = await Promise.all([
      Student.query()
        .where('teacherId', auth.user!.id)
        .whereNull('archivedAt')
        .orderBy('fullName', 'asc'),
      db.from('course_student_assignments').where('course_id', course.id).select('student_id'),
    ])
    const assignedStudentIds = assignedRows.map((row) => Number(row.student_id))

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
    const videoCount = blocks.filter((block) => block.type === 'video').length
    const learningOutcomes = (course.learningOutcomes || '')
      .split('\n')
      .map((outcome) => outcome.trim())
      .filter(Boolean)

    return view.render('pages/dashboard/course', {
      course,
      lessons: lessonsWithBlocks,
      videoCount,
      learningOutcomes,
      students,
      assignedStudentIds,
    })
  }

  async updateAssignments({ auth, params, request, response, session }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .firstOrFail()
    const { studentIds = [] } = await request.validateUsing(assignCourseValidator)
    const uniqueStudentIds = [...new Set(studentIds)]
    const eligibleStudents = uniqueStudentIds.length
      ? await Student.query()
          .where('teacherId', auth.user!.id)
          .whereNull('archivedAt')
          .whereIn('id', uniqueStudentIds)
          .select('id')
      : []

    if (eligibleStudents.length !== uniqueStudentIds.length) {
      session.flash('error', 'One or more selected students are unavailable.')
      return response.redirect().toRoute('courses.show', { id: course.id })
    }

    await db.transaction(async (trx) => {
      await trx.from('course_student_assignments').where('course_id', course.id).delete()
      if (uniqueStudentIds.length) {
        const now = DateTime.now().toSQL()!
        await trx.table('course_student_assignments').insert(
          uniqueStudentIds.map((studentId) => ({
            course_id: course.id,
            student_id: studentId,
            assigned_at: now,
            created_at: now,
          }))
        )
      }
    })

    session.flash('success', 'Course assignments updated successfully.')
    return response.redirect().toRoute('courses.show', { id: course.id })
  }

  async preview({ auth, params, view }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.id)
      .firstOrFail()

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

    return view.render('pages/dashboard/course_preview', {
      course,
      lessons: lessonsWithBlocks,
      videoCount: blocks.filter((block) => block.type === 'video').length,
      learningOutcomes,
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const { title, description, learningOutcomes, estimatedMinutes } =
      await request.validateUsing(createCourseValidator)

    await Course.create({
      teacherId: auth.user!.id,
      title,
      description: description || null,
      learningOutcomes: learningOutcomes || null,
      estimatedMinutes: estimatedMinutes ? Number(estimatedMinutes) : null,
    })

    session.flash('success', 'Course created successfully')
    return response.redirect().toRoute('courses')
  }
}
