import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const programId = parseInt(getRouterParam(event, 'id') || '0')
  const itemId = parseInt(getRouterParam(event, 'itemId') || '0')
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!programId || !itemId || !keycloakUserId) {
    throw createError({ statusCode: 400, message: 'Données invalides' })
  }

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const item = await prisma.programItem.findFirst({
    where: { id: itemId, programId, program: { profileId: profile.id } }
  })
  if (!item) throw createError({ statusCode: 404, message: 'Item non trouvé' })

  const data: Record<string, unknown> = {}
  if (body.sets !== undefined) data.sets = body.sets === null ? null : Math.max(0, Number(body.sets))
  if (body.reps !== undefined) data.reps = body.reps === null ? null : Math.max(0, Number(body.reps))
  if (body.weightKg !== undefined) data.weightKg = body.weightKg === null ? null : Math.max(0, Number(body.weightKg))
  if (body.durationSec !== undefined) data.durationSec = body.durationSec === null ? null : Math.max(0, Number(body.durationSec))

  return await prisma.programItem.update({ where: { id: itemId }, data })
})
