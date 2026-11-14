import vine from '@vinejs/vine'

export const createLessonValidator = vine.create({
  title: vine.string().trim().minLength(2).maxLength(150),
  estimatedMinutes: vine
    .string()
    .regex(/^\d{1,4}$/)
    .nullable()
    .optional(),
})

export const contentBlockTypeValidator = vine.create({
  type: vine.enum(['text', 'video', 'image', 'slides', 'quiz']),
})

const optionalTitle = vine.string().trim().maxLength(180).nullable().optional()

export const textBlockValidator = vine.create({
  title: optionalTitle,
  body: vine.string().trim().minLength(1).maxLength(12000),
})

export const videoBlockValidator = vine.create({
  title: optionalTitle,
  url: vine.string().trim().url().maxLength(2048),
})

export const imageBlockValidator = vine.create({
  title: optionalTitle,
  url: vine.string().trim().url().maxLength(2048),
  alt: vine.string().trim().maxLength(250).nullable().optional(),
})

export const slidesBlockValidator = vine.create({
  title: optionalTitle,
  url: vine.string().trim().url().maxLength(2048),
  description: vine.string().trim().maxLength(1000).nullable().optional(),
})

export const quizBlockValidator = vine.create({
  question: vine.string().trim().minLength(2).maxLength(1000),
  optionOne: vine.string().trim().minLength(1).maxLength(500),
  optionTwo: vine.string().trim().minLength(1).maxLength(500),
  optionThree: vine.string().trim().minLength(1).maxLength(500),
  optionFour: vine.string().trim().minLength(1).maxLength(500),
  correctOption: vine.enum(['1', '2', '3', '4']),
  explanation: vine.string().trim().maxLength(1500).nullable().optional(),
})
