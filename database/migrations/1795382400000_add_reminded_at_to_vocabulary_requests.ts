import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_requests'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('reminded_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('reminded_at')
    })
  }
}
