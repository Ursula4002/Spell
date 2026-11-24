import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected categoriesTable = 'vocabulary_categories'
  protected entriesTable = 'vocabulary_entries'

  async up() {
    this.schema.createTable(this.categoriesTable, (table) => {
      table.increments('id').notNullable()
      table.string('name', 80).notNullable()
      table.string('slug', 90).notNullable().unique()
      table.text('description').nullable()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })

    this.schema.createTable(this.entriesTable, (table) => {
      table.increments('id').notNullable()
      table.integer('category_id').unsigned().notNullable()
      table.string('term', 120).notNullable()
      table.string('normalized_term', 120).notNullable()
      table.string('entry_type', 30).notNullable().defaultTo('word')
      table.integer('definition_index').nullable()
      table.integer('created_by').unsigned().nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.foreign('category_id').references('vocabulary_categories.id').onDelete('CASCADE')
      table.foreign('created_by').references('users.id').onDelete('SET NULL')
      table.unique(['category_id', 'normalized_term'])
      table.index(['category_id', 'term'])
    })

    this.defer(async (db) => {
      const createdAt = new Date()
      await db.table(this.categoriesTable).insert([
        {
          name: 'Household',
          slug: 'household',
          description: 'Objects and activities around the home.',
          sort_order: 1,
          created_at: createdAt,
        },
        {
          name: 'Family',
          slug: 'family',
          description: 'Family members and relationships.',
          sort_order: 2,
          created_at: createdAt,
        },
        {
          name: 'Food',
          slug: 'food',
          description: 'Ingredients, meals, and eating out.',
          sort_order: 3,
          created_at: createdAt,
        },
        {
          name: 'City life',
          slug: 'city-life',
          description: 'Places, services, and getting around town.',
          sort_order: 4,
          created_at: createdAt,
        },
        {
          name: 'Work & jobs',
          slug: 'work-jobs',
          description: 'Workplaces, careers, and professional life.',
          sort_order: 5,
          created_at: createdAt,
        },
        {
          name: 'Everyday expressions',
          slug: 'everyday-expressions',
          description: 'Natural phrases for daily conversations.',
          sort_order: 6,
          created_at: createdAt,
        },
        {
          name: 'Phrasal verbs',
          slug: 'phrasal-verbs',
          description: 'Common verb phrases and how people use them.',
          sort_order: 7,
          created_at: createdAt,
        },
        {
          name: 'Idioms',
          slug: 'idioms',
          description: 'Expressions whose meaning is not always literal.',
          sort_order: 8,
          created_at: createdAt,
        },
        {
          name: 'False friends',
          slug: 'false-friends',
          description: 'English words that can mislead French speakers.',
          sort_order: 9,
          created_at: createdAt,
        },
      ])
    })
  }

  async down() {
    this.schema.dropTable(this.entriesTable)
    this.schema.dropTable(this.categoriesTable)
  }
}
