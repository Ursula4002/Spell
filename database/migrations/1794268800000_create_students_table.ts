import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'students'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('teacher_id').unsigned().notNullable()
      table.string('full_name', 120).notNullable()
      table.string('email', 254).nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.foreign('teacher_id').references('users.id').onDelete('CASCADE')
      table.index(['teacher_id', 'full_name'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
