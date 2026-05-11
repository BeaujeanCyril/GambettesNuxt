import { findOrCreateProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!keycloakUserId) {
    throw createError({ statusCode: 400, message: 'keycloakUserId requis' })
  }
  return await findOrCreateProfile(keycloakUserId)
})
