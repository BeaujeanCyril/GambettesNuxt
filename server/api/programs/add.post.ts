import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const name = (body?.name as string || '').trim()
  if (!keycloakUserId || !name) throw createError({ statusCode: 400, message: 'keycloakUserId et name requis' })

  const profile = await findOrCreateProfile(keycloakUserId)
  const last = await prisma.program.findFirst({ where: { profileId: profile.id }, orderBy: { position: 'desc' } })
  const position = (last?.position ?? -1) + 1

  return await prisma.program.create({
    data: {
      profileId: profile.id,
      name,
      emoji: (body.emoji as string) || '📋',
      daysOfWeek: body.daysOfWeek ? String(body.daysOfWeek) : null,
      position
    }
  })
})
