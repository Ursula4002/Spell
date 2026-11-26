import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'vocabulary_requests'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('student_id').unsigned().notNullable()
      table.integer('requested_by_user_id').unsigned().notNullable()
      table.string('status', 20).notNullable().defaultTo('open')
      table.timestamp('created_at').notNullable()
      table.timestamp('fulfilled_at').nullable()
      table.foreign('student_id').references('students.id').onDelete('CASCADE')
      table.foreign('requested_by_user_id').references('users.id').onDelete('CASCADE')
      table.index(['status', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
