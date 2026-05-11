import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const keycloakUserId = (query.keycloakUserId as string || '').trim()
  if (!keycloakUserId) throw createError({ statusCode: 400, message: 'keycloakUserId requis' })

  const profile = await findProfile(keycloakUserId)
  if (!profile) return []

  return await prisma.exercise.findMany({
    where: { profileId: profile.id },
    orderBy: [{ position: 'asc' }, { name: 'asc' }]
  })
})
