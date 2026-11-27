import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'likes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.integer('user_id').unsigned().notNullable().references('id').inTable('users')
      table.integer('post_id').unsigned().notNullable().references('id').inTable('posts')
      table.timestamp('created_at').notNullable()

      table.unique(['user_id', 'post_id'])
      table.index(['post_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
