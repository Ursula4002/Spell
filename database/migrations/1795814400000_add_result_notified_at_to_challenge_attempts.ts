import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'challenge_attempts'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('result_notified_at').nullable()
      table.index(['student_id', 'result_notified_at'], 'challenge_attempts_result_notifications_index')
    })
    this.defer(async (db) => {
      await db.raw('UPDATE ?? SET ?? = ??', [
        this.tableName,
        'result_notified_at',
        'completed_at',
      ])
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropIndex(['student_id', 'result_notified_at'], 'challenge_attempts_result_notifications_index')
      table.dropColumn('result_notified_at')
    })
  }
}
