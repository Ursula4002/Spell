import Student from '#models/student'
import User from '#models/user'
import db from '@adonisjs/lucid/services/db'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import {
  createVocabularyCategoryValidator,
  createVocabularyEntryValidator,
  updateVocabularyEntryValidator,
} from '#validators/vocabulary'
import { lookupLearnerDictionary } from '#services/merriam_webster'

function normalizeTerm(term: string) {
  return term.normalize('NFKC').trim().toLocaleLowerCase('en-US').replace(/\s+/g, ' ')
}

function splitExamples(value: string | null | undefined) {
  return (value || '')
    .split(/\r?\n/)
    .map((example) => example.trim())
    .filter(Boolean)
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default class VocabularyController {
  async learnerUpdates({ auth }: HttpContext) {
    const user = auth.user as User
    const student = await db.from('students').where('id', user.studentId!).first()
    const latestEntry = await db.from('vocabulary_entries').max('id as id').first()
    const latestEntryId = Number(latestEntry?.id ?? 0)
    const seenEntryId = Number(student.vocabulary_updates_seen_entry_id ?? 0)
    if (student.vocabulary_updates_seen_entry_id === null) {
      await db.from('students').where('id', student.id).update({ vocabulary_updates_seen_entry_id: latestEntryId })
      return { entries: [] }
    }

    const entries = await db
      .from('vocabulary_entries')
      .whereNotNull('teacher_definition')
      .where('id', '>', seenEntryId)
      .select('id', 'term')
      .orderBy('id', 'desc')
      .limit(5)
    await db.from('students').where('id', student.id).update({ vocabulary_updates_seen_entry_id: latestEntryId })
    return { entries }
  }

  async teacherIndex({ request, view }: HttpContext) {
    const categoryRows = await db
      .from('vocabulary_categories as categories')
      .leftJoin('vocabulary_entries as entries', 'entries.category_id', 'categories.id')
      .select('categories.id', 'categories.name', 'categories.slug', 'categories.description')
      .count('entries.id as entryCount')
      .groupBy(
        'categories.id',
        'categories.name',
        'categories.slug',
        'categories.description',
        'categories.sort_order'
      )
      .orderBy('categories.sort_order', 'asc')
      .orderBy('categories.name', 'asc')
    const categories = categoryRows.map((category) => ({
      ...category,
      entryCount: Number(category.entryCount),
    }))
    const requestedCategoryId = String(request.input('categoryId', '')).trim()
    const selectedCategoryId = categories.some(
      (category) => String(category.id) === requestedCategoryId
    )
      ? requestedCategoryId
      : ''
    const selectedCategory = categories.find(
      (category) => String(category.id) === selectedCategoryId
    ) || null
    const requestedMode = request.input('mode')
    const activeMode = ['theme', 'word', 'expression'].includes(requestedMode)
      ? requestedMode
      : categories.length
        ? 'word'
        : 'theme'
    const entryQuery = db
      .from('vocabulary_entries as entries')
      .join('vocabulary_categories as categories', 'categories.id', 'entries.category_id')
      .select(
        'entries.id',
        'entries.term',
        'entries.entry_type as entryType',
        'entries.teacher_definition as teacherDefinition',
        'entries.example_sentence as exampleSentence',
        'categories.id as categoryId',
        'categories.name as categoryName'
      )
      .orderBy('categories.sort_order', 'asc')
      .orderBy('entries.term', 'asc')

    if (selectedCategoryId) entryQuery.where('categories.id', Number(selectedCategoryId))
    const entries = selectedCategoryId
      ? (await entryQuery).map((entry) => ({
          ...entry,
          exampleSentences: splitExamples(entry.exampleSentence),
        }))
      : []

    return view.render('pages/dashboard/vocabulary', {
      categories,
      entries,
      selectedCategoryId,
      selectedCategory,
      activeMode,
    })
  }

  async storeCategory({ request, response, session }: HttpContext) {
    const { name, description } = await request.validateUsing(createVocabularyCategoryValidator)
    const requestedMode = request.input('returnMode')
    const mode = ['theme', 'word', 'expression'].includes(requestedMode) ? requestedMode : 'theme'
    const slug = slugify(name)
    const existing = await db.from('vocabulary_categories').where('slug', slug).first()

    if (existing) {
      session.flash('error', 'A theme with that name already exists.')
      return response.redirect().withQs({ mode }).toRoute('vocabulary')
    }

    await db.table('vocabulary_categories').insert({
      name,
      slug,
      description: description || null,
      sort_order: 100,
      created_at: DateTime.now().toSQL()!,
    })

    session.flash('success', 'Theme added to your vocabulary library.')
    return response.redirect().withQs({ mode }).toRoute('vocabulary')
  }

  async storeEntry({ request, response, session, auth }: HttpContext) {
    const { categoryId, term, entryType, definitionIndex, teacherDefinition, exampleSentence } = await request.validateUsing(
      createVocabularyEntryValidator
    )

    const hasDictionaryMeaning = entryType === 'word' && definitionIndex !== undefined && Boolean(teacherDefinition)
    const hasCustomMeaning = entryType !== 'word' && definitionIndex === undefined && Boolean(teacherDefinition)

    if (!hasDictionaryMeaning && !hasCustomMeaning) {
      session.flash('error', 'Look up a dictionary definition or enter a custom meaning for this expression.')
      return response.redirect().toRoute('vocabulary')
    }

    const category = await db.from('vocabulary_categories').where('id', categoryId).first()

    if (!category) {
      session.flash('error', 'Choose a valid vocabulary theme.')
      return response.redirect().toRoute('vocabulary')
    }

    const normalizedTerm = normalizeTerm(term)
    const existing = await db
      .from('vocabulary_entries')
      .where('category_id', categoryId)
      .where('normalized_term', normalizedTerm)
      .first()

    if (existing) {
      session.flash('error', 'That term is already in this theme.')
      return response.redirect().toRoute('vocabulary')
    }

    await db.table('vocabulary_entries').insert({
      category_id: categoryId,
      term: term.trim(),
      normalized_term: normalizedTerm,
      entry_type: entryType,
      definition_index: definitionIndex ?? null,
      teacher_definition: teacherDefinition || null,
      example_sentence: exampleSentence || null,
      created_by: (auth.user as User).id,
      created_at: DateTime.now().toSQL()!,
    })

    session.flash('success', 'Term added to the shared vocabulary library.')
    return response.redirect().withQs({ categoryId }).toRoute('vocabulary')
  }

  async lookupEntry({ request, response }: HttpContext) {
    const term = String(request.input('term', '')).trim()

    if (!term || term.length > 120) {
      return response.badRequest({ status: 'invalid', definitions: [] })
    }

    return response.json(await lookupLearnerDictionary(term))
  }

  async destroyEntry({ params, request, response, session }: HttpContext) {
    const categoryId = String(request.input('categoryId', '')).trim()
    const deleted = await db.from('vocabulary_entries').where('id', params.id).delete()

    if (!deleted) session.flash('error', 'That vocabulary entry could not be found.')
    else session.flash('success', 'Vocabulary entry removed.')

    if (/^\d+$/.test(categoryId)) {
      return response.redirect().withQs({ categoryId }).toRoute('vocabulary')
    }

    return response.redirect().toRoute('vocabulary')
  }

  async updateEntry({ params, request, response, session }: HttpContext) {
    const { categoryId, term, entryType, teacherDefinition, exampleSentence } =
      await request.validateUsing(updateVocabularyEntryValidator)
    const currentEntry = await db.from('vocabulary_entries').where('id', params.id).first()

    if (!currentEntry) {
      session.flash('error', 'That vocabulary entry could not be found.')
      return response.redirect().toRoute('vocabulary')
    }

    const category = await db.from('vocabulary_categories').where('id', categoryId).first()
    if (!category) {
      session.flash('error', 'Choose a valid vocabulary theme.')
      return response.redirect().toRoute('vocabulary')
    }

    const normalizedTerm = normalizeTerm(term)
    const duplicate = await db
      .from('vocabulary_entries')
      .where('category_id', categoryId)
      .where('normalized_term', normalizedTerm)
      .whereNot('id', params.id)
      .first()

    if (duplicate) {
      session.flash('error', 'That term is already in this theme.')
      return response.redirect().withQs({ categoryId }).toRoute('vocabulary')
    }

    await db
      .from('vocabulary_entries')
      .where('id', params.id)
      .update({
        category_id: categoryId,
        term: term.trim(),
        normalized_term: normalizedTerm,
        entry_type: entryType,
        definition_index:
          normalizeTerm(currentEntry.term) === normalizedTerm ? currentEntry.definition_index : null,
        teacher_definition: teacherDefinition || null,
        example_sentence: exampleSentence || null,
        updated_at: DateTime.now().toSQL()!,
      })

    session.flash('success', 'Vocabulary entry updated.')
    return response.redirect().withQs({ categoryId }).toRoute('vocabulary')
  }

  async learnerIndex({ auth, request, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const requestedCategoryId = String(request.input('categoryId', '')).trim()
    const categoryRows = await db
      .from('vocabulary_categories as categories')
      .leftJoin('vocabulary_entries as entries', 'entries.category_id', 'categories.id')
      .select('categories.id', 'categories.name', 'categories.slug', 'categories.description')
      .count('entries.id as entryCount')
      .groupBy(
        'categories.id',
        'categories.name',
        'categories.slug',
        'categories.description',
        'categories.sort_order'
      )
      .orderBy('categories.sort_order', 'asc')
      .orderBy('categories.name', 'asc')
    const categories = categoryRows.map((category) => ({
      ...category,
      entryCount: Number(category.entryCount),
    }))
    const selectedCategoryId = categories.some(
      (category) => String(category.id) === requestedCategoryId
    )
      ? requestedCategoryId
      : ''
    const selectedCategory = categories.find(
      (category) => String(category.id) === selectedCategoryId
    ) || null

    const entryQuery = db
      .from('vocabulary_entries as entries')
      .join('vocabulary_categories as categories', 'categories.id', 'entries.category_id')
      .select(
        'entries.id',
        'entries.term',
        'entries.entry_type as entryType',
        'entries.teacher_definition as teacherDefinition',
        'entries.example_sentence as exampleSentence',
        'categories.name as categoryName',
        'categories.id as categoryId'
      )
      .orderBy('categories.sort_order', 'asc')
      .orderBy('entries.term', 'asc')

    if (selectedCategoryId) {
      entryQuery.where('categories.id', Number(selectedCategoryId))
    }

    const entries = selectedCategoryId
      ? (await entryQuery).map((entry) => ({
          ...entry,
          exampleSentences: splitExamples(entry.exampleSentence),
        }))
      : []

    return view.render('pages/learner/vocabulary', {
      student,
      categories,
      selectedCategory,
      entries,
      selectedCategoryId,
    })
  }

  async learnerShow({ auth, params, request, response, view }: HttpContext) {
    const user = auth.user as User
    const student = await Student.query()
      .where('id', user.studentId!)
      .whereNull('archivedAt')
      .firstOrFail()
    const entry = await db
      .from('vocabulary_entries as entries')
      .join('vocabulary_categories as categories', 'categories.id', 'entries.category_id')
      .where('entries.id', params.id)
      .select(
        'entries.id',
        'entries.term',
        'entries.entry_type as entryType',
        'entries.teacher_definition as teacherDefinition',
        'entries.example_sentence as exampleSentence',
        'entries.definition_index as definitionIndex',
        'categories.name as categoryName'
      )
      .first()

    if (!entry) return response.notFound('Vocabulary entry not found')

    const entryWithExamples = {
      ...entry,
      exampleSentences: splitExamples(entry.exampleSentence),
    }

    const lookupRequested = !entryWithExamples.teacherDefinition && request.input('lookup') === '1'
    const dictionary = lookupRequested ? await lookupLearnerDictionary(entryWithExamples.term) : null
    const selectedDefinition =
      dictionary?.status === 'ready' && Number.isInteger(entryWithExamples.definitionIndex)
        ? dictionary.definitions[entryWithExamples.definitionIndex]
        : null
    if (selectedDefinition && dictionary) dictionary.definitions = [selectedDefinition]

    return view.render('pages/learner/vocabulary_show', {
      student,
      entry: entryWithExamples,
      dictionary,
      lookupRequested,
    })
  }
}
