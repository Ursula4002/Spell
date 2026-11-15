import vine from '@vinejs/vine'

export const assignCourseValidator = vine.create({
  studentIds: vine.array(vine.number()).optional(),
})
