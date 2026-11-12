import vine from '@vinejs/vine'

export const createCourseValidator = vine.create({
  title: vine.string().trim().minLength(2).maxLength(150),
  description: vine.string().trim().maxLength(1000).nullable().optional(),
})
