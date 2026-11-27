import { isAbsolute } from 'node:path'
import app from '@adonisjs/core/services/app'
import env from '#start/env'

const configuredPath = env.get('UPLOADS_PATH')
if (configuredPath && !isAbsolute(configuredPath)) {
  throw new Error('UPLOADS_PATH must be an absolute path')
}

export default { path: configuredPath || app.tmpPath('uploads') }
