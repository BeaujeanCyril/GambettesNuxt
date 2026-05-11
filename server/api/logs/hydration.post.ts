import prisma from '~/server/utils/db'
import { findOrCreateProfile } from '~/server/utils/profile'

const VALID_KINDS = ['water', 'tea', 'coffee']

function dayDate(dateStr?: string): Date {
  const d = dateStr ? new Date(dateStr + 'T00:00:00Z') : new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  const kind = (body?.kind as string || '').trim()
  const amountMl = Number(body?.amountMl)
  const dateStr = body?.date as string | undefined

  if (!keycloakUserId || !kind || !amountMl || amountMl <= 0) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }
  if (!VALID_KINDS.includes(kind)) {
    throw createError({ statusCode: 400, message: 'kind invalide (water | tea | coffee)' })
  }

  const profile = await findOrCreateProfile(keycloakUserId)

  return await prisma.hydrationLog.create({
    data: { profileId: profile.id, kind, amountMl: Math.round(amountMl), date: dayDate(dateStr) }
  })
})
