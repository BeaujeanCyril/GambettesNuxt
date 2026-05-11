import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const programId = parseInt(getRouterParam(event, 'id') || '0')
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const exerciseId = parseInt(body?.exerciseId)
  if (!programId || !exerciseId || !keycloakUserId) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const program = await prisma.program.findFirst({ where: { id: programId, profileId: profile.id } })
  if (!program) throw createError({ statusCode: 404, message: 'Programme non trouvé' })

  const exercise = await prisma.exercise.findFirst({ where: { id: exerciseId, profileId: profile.id } })
  if (!exercise) throw createError({ statusCode: 404, message: 'Exercice non trouvé' })

  const last = await prisma.programItem.findFirst({ where: { programId }, orderBy: { position: 'desc' } })
  const position = (last?.position ?? -1) + 1

  return await prisma.programItem.create({
    data: {
      programId,
      exerciseId,
      sets: body.sets ? Number(body.sets) : null,
      reps: body.reps ? Number(body.reps) : null,
      weightKg: body.weightKg ? Number(body.weightKg) : null,
      durationSec: body.durationSec ? Number(body.durationSec) : null,
      position
    }
  })
})
