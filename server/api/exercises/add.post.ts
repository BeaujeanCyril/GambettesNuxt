import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

const VALID_TYPES = ['weights', 'calisthenics', 'cardio']

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const name = (body?.name as string || '').trim()
  const type = (body?.type as string || '').trim()
  const emoji = (body?.emoji as string) || '💪'

  if (!keycloakUserId || !name || !type) {
    throw createError({ statusCode: 400, message: 'keycloakUserId, name et type requis' })
  }
  if (!VALID_TYPES.includes(type)) {
    throw createError({ statusCode: 400, message: 'type invalide' })
  }

  const profile = await findOrCreateProfile(keycloakUserId)

  const last = await prisma.exercise.findFirst({
    where: { profileId: profile.id },
    orderBy: { position: 'desc' }
  })
  const position = (last?.position ?? -1) + 1

  return await prisma.exercise.create({
    data: {
      profileId: profile.id,
      name,
      type,
      emoji,
      position,
      defaultSets: body.defaultSets ? Number(body.defaultSets) : null,
      defaultReps: body.defaultReps ? Number(body.defaultReps) : null,
      defaultWeightKg: body.defaultWeightKg ? Number(body.defaultWeightKg) : null,
      defaultDurationSec: body.defaultDurationSec ? Number(body.defaultDurationSec) : null,
      notes: body.notes ? String(body.notes) : null
    }
  })
})
