import type { PlatformRole } from '@/redux/types/user'

export enum VectorDbSource {
  PINECONE = 0,
  WEAVIATE = 1,
}

export const getVectorDBName = (value: number): string => {
  switch (value) {
    case VectorDbSource.PINECONE:
      return 'Pinecone (public)'
    case VectorDbSource.WEAVIATE:
      return 'Weaviate (private)'
    default:
      return 'Unknown'
  }
}

export enum AvatarType {
  INITIALS = 'initials',
  PRESET = 'preset',
  CUSTOM = 'custom',
}

export const EMAIL_DELIVERY_UNAVAILABLE_MESSAGE =
  "This server isn't set up to send verification emails. Contact your deployment administrator for help."

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  SUPERADMIN: 'Super Admin',
  SUPERVISOR: 'Supervisor',
  RESEARCHER: 'Researcher',
  USER: 'User',
  CREATOR: 'Creator',
  SB_USER: 'SocraticBots User',
}
