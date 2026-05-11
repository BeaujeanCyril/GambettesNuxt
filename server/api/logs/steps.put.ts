import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

function dayDate(dateStr?: string): Date {
  const d = dateStr ? new Date(dateStr + 'T00:00:00Z') : new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const steps = Number(body?.steps)
  const dateStr = body?.date as string | undefined

  if (!keycloakUserId || !Number.isFinite(steps) || steps < 0) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }

  const profile = await findOrCreateProfile(keycloakUserId)
  const date = dayDate(dateStr)

  return await prisma.stepsLog.upsert({
    where: { profileId_date: { profileId: profile.id, date } },
    update: { steps: Math.round(steps) },
    create: { profileId: profile.id, date, steps: Math.round(steps) }
  })
})
