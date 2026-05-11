import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const id = parseInt(getRouterParam(event, 'id') || '0')
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!id || !keycloakUserId) throw createError({ statusCode: 400, message: 'Données invalides' })

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const existing = await prisma.exercise.findFirst({ where: { id, profileId: profile.id } })
  if (!existing) throw createError({ statusCode: 404, message: 'Exercice non trouvé' })

  await prisma.exercise.delete({ where: { id } })
  return { success: true }
})
