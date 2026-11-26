import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_requests'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('assigned_by_user_id').unsigned().nullable()
      table.timestamp('assignment_seen_at').nullable()
      table.timestamp('reminder_seen_at').nullable()
      table.foreign('assigned_by_user_id').references('users.id').onDelete('SET NULL')
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropForeign(['assigned_by_user_id'])
      table.dropColumn('reminder_seen_at')
      table.dropColumn('assignment_seen_at')
      table.dropColumn('assigned_by_user_id')
    })
  }
}
