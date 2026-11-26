import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_requests'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('assigned_teacher_user_id').unsigned().nullable()
      table.timestamp('assigned_at').nullable()
      table.timestamp('reminded_at').nullable()
      table.foreign('assigned_teacher_user_id').references('users.id').onDelete('SET NULL')
      table.index(['assigned_teacher_user_id', 'status'])
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropForeign(['assigned_teacher_user_id'])
      table.dropIndex(['assigned_teacher_user_id', 'status'])
      table.dropColumn('assigned_at')
      table.dropColumn('reminded_at')
      table.dropColumn('assigned_teacher_user_id')
    })
  }
}
