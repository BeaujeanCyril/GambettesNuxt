import prisma from '~/server/utils/db'
import { findProfile } from '~/server/utils/profile'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const keycloakUserId = (body?.keycloakUserId as string || '').trim()
  if (!keycloakUserId) throw createError({ statusCode: 400, message: 'keycloakUserId requis' })

  const profile = await findProfile(keycloakUserId)
  if (!profile) throw createError({ statusCode: 404, message: 'Profil non trouvé' })

  const data: { hydrationGoalMl?: number; stepsGoal?: number; skipGoalSec?: number } = {}
  if (typeof body.hydrationGoalMl === 'number') data.hydrationGoalMl = Math.max(0, body.hydrationGoalMl)
  if (typeof body.stepsGoal === 'number') data.stepsGoal = Math.max(0, body.stepsGoal)
  if (typeof body.skipGoalSec === 'number') data.skipGoalSec = Math.max(0, body.skipGoalSec)

  return await prisma.profile.update({ where: { id: profile.id }, data })
})
