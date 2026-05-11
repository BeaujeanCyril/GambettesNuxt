import prisma from './db'

export async function findOrCreateProfile(keycloakUserId: string) {
  let profile = await prisma.profile.findUnique({ where: { keycloakUserId } })
  if (!profile) {
    profile = await prisma.profile.create({ data: { keycloakUserId } })
  }
  return profile
}

export async function findProfile(keycloakUserId: string) {
  return prisma.profile.findUnique({ where: { keycloakUserId } })
}
