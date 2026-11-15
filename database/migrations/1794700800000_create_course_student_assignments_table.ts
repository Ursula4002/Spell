import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'course_student_assignments'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('course_id').unsigned().notNullable()
      table.integer('student_id').unsigned().notNullable()
      table.timestamp('assigned_at').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.foreign('course_id').references('courses.id').onDelete('CASCADE')
      table.foreign('student_id').references('students.id').onDelete('CASCADE')
      table.unique(['course_id', 'student_id'])
      table.index(['student_id', 'assigned_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
