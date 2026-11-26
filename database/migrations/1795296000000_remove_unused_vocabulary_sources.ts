import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_entries'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('source_name')
      table.dropColumn('source_url')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('source_name', 100).nullable()
      table.text('source_url').nullable()
    })
  }
}
