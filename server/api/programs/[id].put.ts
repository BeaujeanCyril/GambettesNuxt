import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const id = parseInt(getRouterParam(event, 'id') || '0')
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!id || !keycloakUserId) throw createError({ statusCode: 400, message: 'Données invalides' })

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const existing = await prisma.program.findFirst({ where: { id, profileId: profile.id } })
  if (!existing) throw createError({ statusCode: 404, message: 'Programme non trouvé' })

  const data: Record<string, unknown> = {}
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
  if (typeof body.emoji === 'string' && body.emoji) data.emoji = body.emoji
  if (body.daysOfWeek !== undefined) data.daysOfWeek = body.daysOfWeek ? String(body.daysOfWeek) : null

  return await prisma.program.update({ where: { id }, data })
})
