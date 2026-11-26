import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.string('username', 30).nullable()
    })

    this.defer(async (db) => {
      await db.from('users').update({ username: db.raw("'user_' || id") })
    })

    this.schema.alterTable('users', (table) => {
      table.string('username', 30).notNullable().alter()
      table.unique(['username'])
    })
  }

  async down() {
    this.schema.alterTable('users', (table) => {
      table.dropUnique(['username'])
      table.dropColumn('username')
    })
  }
}
