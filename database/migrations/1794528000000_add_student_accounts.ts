import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected usersTable = 'users'

  async up() {
    this.schema.alterTable(this.usersTable, (table) => {
      table.string('role', 20).notNullable().defaultTo('teacher')
      table.boolean('must_change_password').notNullable().defaultTo(false)
      table.integer('student_id').unsigned().nullable().unique()
      table.foreign('student_id').references('students.id').onDelete('CASCADE')
    })
  }

  async down() {
    this.schema.alterTable(this.usersTable, (table) => {
      table.dropForeign('student_id')
      table.dropUnique(['student_id'])
      table.dropColumn('student_id')
      table.dropColumn('must_change_password')
      table.dropColumn('role')
    })
  }
}
