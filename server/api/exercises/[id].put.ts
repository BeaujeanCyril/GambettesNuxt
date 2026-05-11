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

  const data: Record<string, unknown> = {}
  if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim()
  if (typeof body.emoji === 'string' && body.emoji) data.emoji = body.emoji
  if (typeof body.type === 'string' && ['weights', 'calisthenics', 'cardio'].includes(body.type)) data.type = body.type
  if (body.defaultSets !== undefined) data.defaultSets = body.defaultSets === null ? null : Math.max(0, Number(body.defaultSets))
  if (body.defaultReps !== undefined) data.defaultReps = body.defaultReps === null ? null : Math.max(0, Number(body.defaultReps))
  if (body.defaultWeightKg !== undefined) data.defaultWeightKg = body.defaultWeightKg === null ? null : Math.max(0, Number(body.defaultWeightKg))
  if (body.defaultDurationSec !== undefined) data.defaultDurationSec = body.defaultDurationSec === null ? null : Math.max(0, Number(body.defaultDurationSec))
  if (body.notes !== undefined) data.notes = body.notes ? String(body.notes) : null

  return await prisma.exercise.update({ where: { id }, data })
})
