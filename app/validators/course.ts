import vine from '@vinejs/vine'

export const createCourseValidator = vine.create({
  title: vine.string().trim().minLength(2).maxLength(150),
  description: vine.string().trim().maxLength(1000).nullable().optional(),
  learningOutcomes: vine.string().trim().maxLength(4000).nullable().optional(),
  estimatedMinutes: vine.string().regex(/^\d{1,4}$/).nullable().optional(),
})
