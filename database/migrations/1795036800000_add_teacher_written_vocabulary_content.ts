import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_entries'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.text('teacher_definition').nullable()
      table.text('example_sentence').nullable()
      table.string('source_name', 100).nullable()
      table.text('source_url').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('teacher_definition')
      table.dropColumn('example_sentence')
      table.dropColumn('source_name')
      table.dropColumn('source_url')
    })
  }
}
