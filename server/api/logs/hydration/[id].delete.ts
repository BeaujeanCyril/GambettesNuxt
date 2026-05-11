import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const id = parseInt(getRouterParam(event, 'id') || '0')
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!id || !keycloakUserId) throw createError({ statusCode: 400, message: 'Données invalides' })

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const entry = await prisma.hydrationLog.findFirst({ where: { id, profileId: profile.id } })
  if (!entry) throw createError({ statusCode: 404, message: 'Entrée non trouvée' })

  await prisma.hydrationLog.delete({ where: { id } })
  return { success: true }
})
