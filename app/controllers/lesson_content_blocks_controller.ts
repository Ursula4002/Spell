import {
  CourseSchema as Course,
  LessonContentBlockSchema as LessonContentBlock,
  LessonSchema as Lesson,
} from '#database/schema'
import {
  contentBlockTypeValidator,
  imageBlockValidator,
  quizBlockValidator,
  slidesBlockValidator,
  textBlockValidator,
  videoBlockValidator,
} from '#validators/lesson'
import type { HttpContext } from '@adonisjs/core/http'

Course.table = 'courses'
Lesson.table = 'lessons'
LessonContentBlock.table = 'lesson_content_blocks'

function videoEmbedUrl(value: string) {
  const url = new URL(value)
  let videoId: string | undefined

  if (url.hostname === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0]
  } else if (url.hostname.endsWith('youtube.com') || url.hostname.endsWith('youtube-nocookie.com')) {
    videoId = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).at(-1)
  } else if (url.hostname === 'vimeo.com' || url.hostname === 'www.vimeo.com') {
    videoId = url.pathname.split('/').filter(Boolean).at(-1)
    if (videoId) return `https://player.vimeo.com/video/${videoId}`
  }

  if (videoId && /^[A-Za-z0-9_-]+$/.test(videoId)) {
    return `https://www.youtube-nocookie.com/embed/${videoId}`
  }

  return value
}

function slidesEmbedUrl(value: string) {
  const url = new URL(value)
  const presentation = url.pathname.match(/\/presentation\/d\/([^/]+)/)
  if (url.hostname === 'docs.google.com' && presentation) {
    return `https://docs.google.com/presentation/d/${presentation[1]}/embed`
  }

  return value
}

export default class LessonContentBlocksController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.courseId)
      .firstOrFail()
    const lesson = await Lesson.query()
      .where('courseId', course.id)
      .where('id', params.lessonId)
      .firstOrFail()
    const { type } = await request.validateUsing(contentBlockTypeValidator)
    let title: string | null = null
    let content: Record<string, unknown> = {}

    switch (type) {
      case 'text': {
        const data = await request.validateUsing(textBlockValidator)
        title = data.title || null
        content = { body: data.body }
        break
      }
      case 'video': {
        const data = await request.validateUsing(videoBlockValidator)
        title = data.title || null
        content = { url: data.url, embedUrl: videoEmbedUrl(data.url) }
        break
      }
      case 'image': {
        const data = await request.validateUsing(imageBlockValidator)
        title = data.title || null
        content = { url: data.url, alt: data.alt || '' }
        break
      }
      case 'slides': {
        const data = await request.validateUsing(slidesBlockValidator)
        title = data.title || null
        content = {
          url: data.url,
          embedUrl: slidesEmbedUrl(data.url),
          description: data.description || '',
        }
        break
      }
      case 'quiz': {
        const data = await request.validateUsing(quizBlockValidator)
        title = 'Quiz question'
        content = {
          question: data.question,
          options: [data.optionOne, data.optionTwo, data.optionThree, data.optionFour],
          correctOption: Number(data.correctOption) - 1,
          explanation: data.explanation || '',
        }
        break
      }
    }

    const blockCount = await LessonContentBlock.query()
      .where('lessonId', lesson.id)
      .count('* as count')

    await LessonContentBlock.create({
      lessonId: lesson.id,
      type,
      title,
      content: JSON.stringify(content),
      sortOrder: Number(blockCount[0]?.$extras.count ?? 0),
    })

    session.flash('success', 'Content added to lesson')
    return response.redirect().toRoute('courses.show', { id: course.id })
  }

  async destroy({ auth, params, response, session }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.courseId)
      .firstOrFail()
    const lesson = await Lesson.query()
      .where('courseId', course.id)
      .where('id', params.lessonId)
      .firstOrFail()
    const block = await LessonContentBlock.query()
      .where('lessonId', lesson.id)
      .where('id', params.blockId)
      .firstOrFail()

    await block.delete()
    session.flash('success', 'Content removed from lesson')
    return response.redirect().toRoute('courses.show', { id: course.id })
  }

  async move({ auth, params, response }: HttpContext) {
    const course = await Course.query()
      .where('teacherId', auth.user!.id)
      .where('id', params.courseId)
      .firstOrFail()
    const lesson = await Lesson.query()
      .where('courseId', course.id)
      .where('id', params.lessonId)
      .firstOrFail()
    const blocks = await LessonContentBlock.query()
      .where('lessonId', lesson.id)
      .orderBy('sortOrder', 'asc')
    const index = blocks.findIndex((block) => block.id === Number(params.blockId))
    const neighborIndex = index + (params.direction === 'up' ? -1 : 1)

    if (index >= 0 && neighborIndex >= 0 && neighborIndex < blocks.length) {
      const currentBlock = blocks[index]
      const neighborBlock = blocks[neighborIndex]
      const currentOrder = currentBlock.sortOrder
      currentBlock.sortOrder = neighborBlock.sortOrder
      neighborBlock.sortOrder = currentOrder
      await Promise.all([currentBlock.save(), neighborBlock.save()])
    }

    return response.redirect().toRoute('courses.show', { id: course.id })
  }
}
