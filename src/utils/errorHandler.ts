import axios, { AxiosError } from 'axios'

type ErrorResponse = {
  message?: string
  /** Django REST Framework's key for a refusal such as 403 or 404. */
  detail?: string
  nonFieldErrors?: string[]
  [key: string]: string[] | string | undefined
}

/** A failed request; `fieldErrors` holds DRF's per-field messages from a 400. */
export class RequestError extends Error {
  fieldErrors: Record<string, string>

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.fieldErrors = fieldErrors
  }
}

const NON_FIELD_KEYS = new Set([
  'message',
  'detail',
  'error',
  'nonFieldErrors',
  'validationErrors',
])

export const getFieldErrors = (error: unknown): Record<string, string> => {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) return {}
  const data = error.response.data as ErrorResponse | undefined
  if (!data || typeof data !== 'object') return {}

  const fieldErrors: Record<string, string> = {}
  for (const [key, value] of Object.entries(data)) {
    if (NON_FIELD_KEYS.has(key)) continue
    if (Array.isArray(value) && value.length > 0) {
      fieldErrors[key] = value.join('. ')
    } else if (typeof value === 'string') {
      fieldErrors[key] = value
    }
  }
  return fieldErrors
}

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ErrorResponse>

    if (axiosError.response?.data) {
      const errorData = axiosError.response.data

      // Handle workflow validation errors (camelCase from backend)
      if (
        errorData.validationErrors &&
        Array.isArray(errorData.validationErrors)
      ) {
        const errors = errorData.validationErrors as string[]
        if (errors.length === 1) {
          return errors[0]
        } else if (errors.length > 1) {
          return errors
            .map((err: string, i: number) => `${i + 1}. ${err}`)
            .join('\n')
        }
      }

      if (errorData.message) {
        return errorData.message
      }

      if (errorData.error) {
        return errorData.error as string
      }

      if (errorData.detail) {
        return errorData.detail
      }

      if (errorData.nonFieldErrors && errorData.nonFieldErrors.length > 0) {
        return errorData.nonFieldErrors.join('. ')
      }

      for (const key in errorData) {
        if (Array.isArray(errorData[key])) {
          const errorArray = errorData[key] as string[]
          if (errorArray.length > 0) {
            return errorArray.join('. ')
          }
        }
      }
    }

    return axiosError.message || 'An unexpected error occurred'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'An unexpected error occurred'
}
