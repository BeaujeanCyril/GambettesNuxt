import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

function dayBounds(dateStr?: string): { from: Date; to: Date; iso: Date } {
  // dateStr au format YYYY-MM-DD (jour local côté client). On délimite en UTC.
  const d = dateStr ? new Date(dateStr + 'T00:00:00Z') : new Date()
  const from = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const to = new Date(from)
  to.setUTCDate(to.getUTCDate() + 1)
  return { from, to, iso: from }
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const keycloakUserId = (query.keycloakUserId as string || '').trim()
  const dateStr = (query.date as string) || undefined
  if (!keycloakUserId) throw createError({ statusCode: 400, message: 'keycloakUserId requis' })

  const profile = await findOrCreateProfile(keycloakUserId)
  const { from, to, iso } = dayBounds(dateStr)

  const [hydration, steps, exercises, skip] = await Promise.all([
    prisma.hydrationLog.findMany({
      where: { profileId: profile.id, date: { gte: from, lt: to } },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.stepsLog.findUnique({ where: { profileId_date: { profileId: profile.id, date: iso } } }),
    prisma.exerciseLog.findMany({
      where: { profileId: profile.id, date: { gte: from, lt: to } },
      include: { exercise: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.skipLog.findMany({
      where: { profileId: profile.id, date: { gte: from, lt: to } },
      orderBy: { createdAt: 'desc' }
    })
  ])

  return {
    profile,
    date: iso.toISOString().slice(0, 10),
    hydration,
    steps,
    exercises,
    skip
  }
})
