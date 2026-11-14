import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected coursesTable = 'courses'
  protected blocksTable = 'lesson_content_blocks'

  async up() {
    this.schema.alterTable(this.coursesTable, (table) => {
      table.text('learning_outcomes').nullable()
      table.integer('estimated_minutes').nullable()
    })

    this.schema.createTable(this.blocksTable, (table) => {
      table.increments('id').notNullable()
      table.integer('lesson_id').unsigned().notNullable()
      table.string('type', 30).notNullable()
      table.string('title', 180).nullable()
      table.text('content').notNullable()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.foreign('lesson_id').references('lessons.id').onDelete('CASCADE')
      table.index(['lesson_id', 'sort_order'])
    })
  }

  async down() {
    this.schema.dropTable(this.blocksTable)
    this.schema.alterTable(this.coursesTable, (table) => {
      table.dropColumn('learning_outcomes')
      table.dropColumn('estimated_minutes')
    })
  }
}
