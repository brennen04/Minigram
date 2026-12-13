import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'follows'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('follower_id').unsigned().notNullable().references('id').inTable('users')
      table.integer('following_id').unsigned().notNullable().references('id').inTable('users')
      table.timestamp('created_at').notNullable()

      table.unique(['follower_id', 'following_id'])
      table.index(['following_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
