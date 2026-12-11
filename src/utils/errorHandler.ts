import axios, { AxiosError } from 'axios'

type ErrorResponse = {
  message?: string
  /** Django REST Framework's key for a refusal such as 403 or 404. */
  detail?: string
  nonFieldErrors?: string[]
  [key: string]: string[] | string | undefined
}

// Answers a proxy sends as an HTML page, with no JSON message to show.
const STATUS_MESSAGES: Record<number, string> = {
  413: 'This upload is larger than the server accepts in one request. Upload fewer or smaller files at a time.',
}

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ErrorResponse>

    const errorData = axiosError.response?.data
    if (errorData && typeof errorData === 'object') {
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

    const status = axiosError.response?.status
    if (status && STATUS_MESSAGES[status]) {
      return STATUS_MESSAGES[status]
    }

    return axiosError.message || 'An unexpected error occurred'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'An unexpected error occurred'
}
