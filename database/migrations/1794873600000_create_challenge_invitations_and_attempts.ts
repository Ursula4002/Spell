import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected invitationsTable = 'challenge_invitations'
  protected attemptsTable = 'challenge_attempts'

  async up() {
    this.schema.createTable(this.invitationsTable, (table) => {
      table.increments('id').notNullable()
      table.integer('challenger_student_id').unsigned().notNullable()
      table.integer('opponent_student_id').unsigned().notNullable()
      table.string('game_type', 30).notNullable()
      table.string('status', 20).notNullable().defaultTo('pending')
      table.text('challenge_data').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('accepted_at').nullable()
      table.timestamp('declined_at').nullable()
      table.timestamp('completed_at').nullable()
      table.timestamp('recipient_notified_at').nullable()

      table.foreign('challenger_student_id').references('students.id').onDelete('CASCADE')
      table.foreign('opponent_student_id').references('students.id').onDelete('CASCADE')
      table.index(['opponent_student_id', 'status', 'created_at'])
      table.index(['challenger_student_id', 'status', 'created_at'])
    })

    this.schema.createTable(this.attemptsTable, (table) => {
      table.increments('id').notNullable()
      table.integer('challenge_id').unsigned().notNullable()
      table.integer('student_id').unsigned().notNullable()
      table.integer('score').notNullable()
      table.text('answers').notNullable()
      table.timestamp('completed_at').notNullable()
      table.timestamp('created_at').notNullable()

      table.foreign('challenge_id').references('challenge_invitations.id').onDelete('CASCADE')
      table.foreign('student_id').references('students.id').onDelete('CASCADE')
      table.unique(['challenge_id', 'student_id'])
      table.index(['challenge_id', 'score'])
    })
  }

  async down() {
    this.schema.dropTable(this.attemptsTable)
    this.schema.dropTable(this.invitationsTable)
  }
}
