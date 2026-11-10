import vine from '@vinejs/vine'

export const createStudentValidator = vine.create({
  fullName: vine.string().trim().minLength(2).maxLength(120),
  email: vine.string().trim().email().maxLength(254).nullable().optional(),
})
