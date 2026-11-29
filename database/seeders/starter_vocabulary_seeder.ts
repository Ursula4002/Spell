import { BaseSeeder } from '@adonisjs/lucid/seeders'

export default class StarterVocabularySeeder extends BaseSeeder {
  async run() {
    const createdAt = new Date()

    await this.client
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

    const category = await this.client
      .from('vocabulary_categories')
      .where('slug', 'starter-vocabulary')
      .select('id')
      .first()

    if (!category) return

    const entries = [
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
      {
        term: 'borrow',
        definition: 'To use something that belongs to someone else and return it later.',
        example: 'Could I borrow your notes from yesterday’s lesson?',
      },
      {
        term: 'bargain',
        definition: 'Something bought for less than its usual price.',
        example: 'This jacket was a real bargain at half price.',
      },
      {
        term: 'stumble',
        definition: 'To trip or lose your balance while walking.',
        example: 'He stumbled on the uneven pavement but stayed on his feet.',
      },
      {
        term: 'reliable',
        definition: 'Able to be trusted or depended on.',
        example: 'We need a reliable person to lead the group project.',
      },
      {
        term: 'eventually',
        definition: 'At the end of a process or after some time.',
        example: 'After trying several routes, we eventually found the station.',
      },
      {
        term: 'guess',
        definition: 'To give an answer without being certain it is correct.',
        example: 'Can you guess which word is hidden in the grid?',
      },
      {
        term: 'avoid',
        definition: 'To stay away from someone or something.',
        example: 'We left early to avoid the traffic.',
      },
      {
        term: 'admit',
        definition: 'To agree that something is true, often unwillingly.',
        example: 'He had to admit that he had made a mistake.',
      },
      {
        term: 'trust',
        definition: 'To believe that someone is honest or reliable.',
        example: 'You can trust her to keep her promise.',
      },
      {
        term: 'aware',
        definition: 'Knowing that something exists or is happening.',
        example: 'Are you aware of the change to the schedule?',
      },
      {
        term: 'eager',
        definition: 'Very interested in doing or having something.',
        example: 'The students were eager to try the new game.',
      },
      {
        term: 'shift',
        definition: 'To move or change position, direction, or focus.',
        example: 'She shifted her attention to the next clue.',
      },
    ]

    await this.client
      .table('vocabulary_entries')
      .insert(
        entries.map((entry) => ({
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
  }
}
