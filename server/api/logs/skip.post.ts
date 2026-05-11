import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

function dayDate(dateStr?: string): Date {
  const d = dateStr ? new Date(dateStr + 'T00:00:00Z') : new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const durationSec = Number(body?.durationSec)
  const dateStr = body?.date as string | undefined

  if (!keycloakUserId || !Number.isFinite(durationSec) || durationSec <= 0) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }

  const profile = await findOrCreateProfile(keycloakUserId)

  return await prisma.skipLog.create({
    data: {
      profileId: profile.id,
      date: dayDate(dateStr),
      durationSec: Math.round(durationSec),
      jumps: body.jumps ? Number(body.jumps) : null
    }
  })
})
