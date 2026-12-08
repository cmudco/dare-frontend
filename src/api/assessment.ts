import { baseRequest } from '@/utils/requests'
import { METHOD } from '@/utils/constants/requests'
import type {
  AssessmentParticipant,
  AssessmentSettingsInput,
  MyAssessmentsResponse,
  OwnedAssessmentGroup,
  StudentAssessment,
  TranscriptRow,
} from '@/redux/types/assessment'

export const getMyAssessmentsAPI = async (): Promise<MyAssessmentsResponse> =>
  await baseRequest<MyAssessmentsResponse>({
    url: 'api/assessments/mine/',
    method: METHOD.GET,
  })

export const joinAssessmentAPI = async (
  accessCode: string
): Promise<StudentAssessment> =>
  await baseRequest<StudentAssessment>({
    url: 'api/assessments/join/',
    method: METHOD.POST,
    data: { accessCode },
  })

export const getOwnedAssessmentGroupsAPI = async (): Promise<
  OwnedAssessmentGroup[]
> =>
  await baseRequest<OwnedAssessmentGroup[]>({
    url: 'api/assessments/owned/',
    method: METHOD.GET,
  })

export const saveAssessmentSettingsAPI = async (
  groupId: number,
  settings: AssessmentSettingsInput
): Promise<OwnedAssessmentGroup> =>
  await baseRequest<OwnedAssessmentGroup>({
    url: `api/assessments/owned/${groupId}/`,
    method: METHOD.PUT,
    data: settings,
  })

export const getAssessmentParticipantsAPI = async (
  groupId: number
): Promise<AssessmentParticipant[]> =>
  await baseRequest<AssessmentParticipant[]>({
    url: `api/assessments/owned/${groupId}/participants/`,
    method: METHOD.GET,
  })

export const getAssessmentTranscriptAPI = async (
  groupId: number,
  studentId: number
): Promise<TranscriptRow[]> =>
  await baseRequest<TranscriptRow[]>({
    url: `api/assessments/owned/${groupId}/transcript/`,
    method: METHOD.GET,
    params: { student: studentId },
  })

export const exportAssessmentTranscriptAPI = async (
  groupId: number,
  studentId?: number
) =>
  await baseRequest({
    url: `api/assessments/owned/${groupId}/export/`,
    method: METHOD.GET,
    params: studentId === undefined ? undefined : { student: studentId },
    responseType: 'blob',
  })
