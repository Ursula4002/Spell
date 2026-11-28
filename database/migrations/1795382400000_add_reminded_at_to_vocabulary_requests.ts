import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  /**
   * `reminded_at` is already created by the earlier
   * `1795209600000_add_assigned_teacher_to_vocabulary_requests` migration.
   * Keep this migration as a no-op so existing migration histories remain valid.
   */
  async up() {}

  async down() {}
}
