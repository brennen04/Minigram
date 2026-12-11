import vine from '@vinejs/vine'

export const updateProfileValidator = vine.create({
  fullName: vine.string().trim().maxLength(100).nullable(),
  bio: vine.string().trim().maxLength(64).nullable(),
})
