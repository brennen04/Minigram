import vine from '@vinejs/vine'

export const createPostValidator = vine.create({
  image: vine.file({ size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] }),
  caption: vine.string().maxLength(128).nullable().optional(),
})
