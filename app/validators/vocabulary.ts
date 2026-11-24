import vine from '@vinejs/vine'

export const createVocabularyCategoryValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(80),
  description: vine.string().trim().maxLength(240).nullable().optional(),
})

export const createVocabularyEntryValidator = vine.create({
  categoryId: vine.number(),
  term: vine.string().trim().minLength(1).maxLength(120),
  entryType: vine.enum(['word', 'expression', 'phrasal_verb', 'idiom', 'false_friend']),
  definitionIndex: vine.number().min(0).max(2).optional(),
  teacherDefinition: vine.string().trim().minLength(1).maxLength(1200).optional(),
  exampleSentence: vine.string().trim().maxLength(2500).nullable().optional(),
})

export const updateVocabularyEntryValidator = vine.create({
  categoryId: vine.number(),
  term: vine.string().trim().minLength(1).maxLength(120),
  entryType: vine.enum(['word', 'expression', 'phrasal_verb', 'idiom', 'false_friend']),
  teacherDefinition: vine.string().trim().maxLength(1200).nullable().optional(),
  exampleSentence: vine.string().trim().maxLength(2500).nullable().optional(),
})
