import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      const createdAt = new Date()

      await db
        .table('vocabulary_categories')
        .insert({
          name: 'Starter vocabulary',
          slug: 'starter-vocabulary',
          description: 'A first set of useful words for games and practice.',
          sort_order: 10,
          created_at: createdAt,
        })
        .onConflict('slug')
        .ignore()

      const category = await db
        .from('vocabulary_categories')
        .where('slug', 'starter-vocabulary')
        .select('id')
        .first()

      if (!category) return

      const starterEntries = [
        {
          term: 'serendipity',
          definition:
            'The chance discovery of something good or useful while looking for something else.',
          example: 'Finding that little café by accident was pure serendipity.',
        },
        {
          term: 'reluctant',
          definition: 'Unwilling or hesitant to do something.',
          example: 'She was reluctant to speak at first, but soon joined the conversation.',
        },
        {
          term: 'subtle',
          definition: 'Not obvious or easy to notice.',
          example: 'There was a subtle difference between the two answers.',
        },
        {
          term: 'meticulous',
          definition: 'Very careful and attentive to every detail.',
          example: 'He keeps meticulous notes during every lesson.',
        },
        {
          term: 'considerate',
          definition: 'Careful not to upset or inconvenience other people.',
          example: 'It was considerate of you to check before using her desk.',
        },
        {
          term: 'wander',
          definition: 'To walk around without a clear direction or purpose.',
          example: 'We wandered around the old town after lunch.',
        },
        {
          term: 'genuine',
          definition: 'Real, sincere, and not pretending.',
          example: 'Her apology sounded genuine.',
        },
        {
          term: 'curious',
          definition: 'Eager to know or learn about something.',
          example: 'The curious student asked three thoughtful questions.',
        },
        {
          term: 'thoughtful',
          definition: 'Showing care for other people’s feelings and needs.',
          example: 'It was thoughtful of him to remember my birthday.',
        },
        {
          term: 'confident',
          definition: 'Sure of your abilities or judgment.',
          example: 'She felt confident after practicing her presentation.',
        },
      ]

      await db
        .table('vocabulary_entries')
        .insert(
          starterEntries.map((entry) => ({
            category_id: category.id,
            term: entry.term,
            normalized_term: entry.term,
            entry_type: 'word',
            definition_index: null,
            teacher_definition: entry.definition,
            example_sentence: entry.example,
            created_by: null,
            created_at: createdAt,
          }))
        )
        .onConflict(['category_id', 'normalized_term'])
        .ignore()
    })
  }

  async down() {
    // Keep starter vocabulary if teachers have edited or used it in their classes.
  }
}
