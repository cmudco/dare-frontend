import { User } from './user'

export interface AuthResponse {
  access: string
  user: User
}

export interface SsoConfig {
  enabled: boolean
  label: string
}

export interface ErrorResponse {
  error: string
  message: string
}

export interface EmailVerificationSentResponse {
  detail: string
  emailDeliveryConfigured: boolean
}

export interface VerifyEmailResponse {
  detail: string
  access?: string
  alreadyVerified?: boolean
  approvalRequired?: boolean
}

export interface ResetPasswordResponse {
  detail: string
}

export interface UploadProfilePictureResponse {
  avatarUrl: string
  avatarType: string
  message: string
}

export interface RegistrationResponse extends EmailVerificationSentResponse {
  approvalRequired: boolean
}
