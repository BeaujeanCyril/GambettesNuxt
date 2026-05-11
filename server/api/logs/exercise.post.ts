import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

function dayDate(dateStr?: string): Date {
  const d = dateStr ? new Date(dateStr + 'T00:00:00Z') : new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const exerciseId = parseInt(body?.exerciseId)
  const dateStr = body?.date as string | undefined

  if (!keycloakUserId || !exerciseId) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }

  const profile = await findOrCreateProfile(keycloakUserId)
  const exercise = await prisma.exercise.findFirst({ where: { id: exerciseId, profileId: profile.id } })
  if (!exercise) throw createError({ statusCode: 404, message: 'Exercice non trouvé' })

  return await prisma.exerciseLog.create({
    data: {
      profileId: profile.id,
      exerciseId,
      date: dayDate(dateStr),
      sets: body.sets ? Number(body.sets) : null,
      reps: body.reps ? Number(body.reps) : null,
      weightKg: body.weightKg ? Number(body.weightKg) : null,
      durationSec: body.durationSec ? Number(body.durationSec) : null,
      notes: body.notes ? String(body.notes) : null
    }
  })
})
