import type { InteractionMode } from '@/utils/constants/interactionMode'
import type { ProactiveHelp } from '@/utils/constants/suggestion'
import { createAsyncThunk } from '@reduxjs/toolkit'
import { endSession, hasSession, signIn, signOut } from '@/utils/authTokens'
import { ChunkSettings, User, UserStats } from '../types/user'
import {
  exchangeSsoCode,
  forgotPasswordUser,
  loginUser,
  registerUser,
  resetPasswordUser,
  getUserDataFromAPI,
  verifyEmailKey,
  uploadProfilePicture,
  resendVerificationEmail,
  getUserStatsFromAPI,
  changePasswordUser,
  updateUserData,
} from '../../api/auth'
import {
  getChunkSettingsAPI,
  getVectorDBPreference,
  updateChunkSettingsAPI,
  updateVectorDBPreference,
} from '@/api/user'

export const userRegister = createAsyncThunk(
  'user/register',
  async (
    formData: {
      name: string
      email: string
      password1: string
      password2: string
      accessCode?: string
    },
    thunkAPI
  ) => {
    try {
      const data = await registerUser(formData)

      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const verifyEmailRegistration = createAsyncThunk(
  'user/verifyEmailRegistration',
  async (formData: { key: string }, thunkAPI) => {
    try {
      return await signIn(() => verifyEmailKey(formData))
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const userLogin = createAsyncThunk(
  'user/login',
  async (credentials: { email: string; password: string }, thunkAPI) => {
    try {
      return await signIn(() => loginUser(credentials))
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const ssoLogin = createAsyncThunk(
  'user/ssoLogin',
  async (code: string, thunkAPI) => {
    try {
      return await signIn(() => exchangeSsoCode(code))
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

const USER_DATA_ATTEMPTS = 10
const USER_DATA_RETRY_MS = 3000

// A failure that leaves the session standing is the network or the backend, for
// example mid-deploy. Showing the login page then would look like a sign-out.
const loadUserData = async (attempt = 1): Promise<User | null> => {
  try {
    return await getUserDataFromAPI()
  } catch (error) {
    if (!hasSession() || attempt === USER_DATA_ATTEMPTS) throw error
    await new Promise((resolve) => setTimeout(resolve, USER_DATA_RETRY_MS))
    return loadUserData(attempt + 1)
  }
}

export const getUserData = createAsyncThunk<
  User,
  void,
  { rejectValue: string }
>('user/getUserData', async (_, thunkAPI) => {
  try {
    const user = await loadUserData()
    if (!user) {
      return thunkAPI.rejectWithValue('No user data found')
    }

    if (!user.isActive) {
      endSession()
      return thunkAPI.rejectWithValue(
        'This user has been set inactive. Please contact your administrator for assistance.'
      )
    }

    return user
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

export const getUserStats = createAsyncThunk<
  UserStats,
  void,
  { rejectValue: string }
>('user/getUserStats', async (_, thunkAPI) => {
  try {
    const response = await getUserStatsFromAPI()
    if (!response) {
      return thunkAPI.rejectWithValue('No stats data found')
    }
    return response as unknown as UserStats
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})

// Signing out takes effect when this is dispatched: state resets and sockets
// close on `pending`, whatever becomes of the revocation.
export const userLogout = createAsyncThunk('user/logoutUser', async () => {
  try {
    await signOut()
  } catch (error) {
    console.error('Revoking the session failed; it will be retried:', error)
  }
})

export const forgotPassword = createAsyncThunk(
  'user/forgotPassword',
  async (formData: { email: string }, thunkAPI) => {
    try {
      const data = await forgotPasswordUser(formData)
      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const resendVerification = createAsyncThunk(
  'user/resendVerification',
  async ({ email }: { email: string }, thunkAPI) => {
    try {
      const response = await resendVerificationEmail({ email })
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const resetPassword = createAsyncThunk(
  'user/resetPassword',
  async (
    formData: {
      new_password1: string
      new_password2: string
      token: string
      uid: string
    },
    thunkAPI
  ) => {
    try {
      const data = await resetPasswordUser(formData)
      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateProfilePicture = createAsyncThunk(
  'user/updateProfilePicture',
  async (formData: FormData, thunkAPI) => {
    try {
      const response = await uploadProfilePicture(formData)
      return response
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const changePassword = createAsyncThunk(
  'user/changePassword',
  async (
    formData: {
      old_password: string
      new_password1: string
      new_password2: string
    },
    thunkAPI
  ) => {
    try {
      const data = await changePasswordUser(formData)

      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateVectorDBSetting = createAsyncThunk(
  'user/updateVectorDBSetting',
  async (formData: { vectorDb: number }, thunkAPI) => {
    try {
      const data = await updateVectorDBPreference(formData)

      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const fetchVectorDBSetting = createAsyncThunk(
  'user/fetchVectorDBSetting',
  async (_, thunkAPI) => {
    try {
      const data = await getVectorDBPreference()

      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const fetchChunkSettings = createAsyncThunk(
  'user/fetchChunkSettings',
  async (_, thunkAPI) => {
    try {
      const data = await getChunkSettingsAPI()
      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateChunkSettings = createAsyncThunk(
  'user/updateChunkSettings',
  async (formData: ChunkSettings, thunkAPI) => {
    try {
      const data = await updateChunkSettingsAPI(formData)
      return data
    } catch (error) {
      return thunkAPI.rejectWithValue((error as Error).message)
    }
  }
)

export const updateUserProfile = createAsyncThunk<
  User,
  {
    avatarType?: string
    avatarPreset?: string | null
    avatarUrl?: string | null
    role?: string
    industry?: string
    purpose?: string
    referralSource?: string
    interactionMode?: InteractionMode
    proactiveHelp?: ProactiveHelp
  },
  { rejectValue: string }
>('user/updateUserProfile', async (formData, thunkAPI) => {
  try {
    const data = await updateUserData(formData)
    return data
  } catch (error) {
    return thunkAPI.rejectWithValue((error as Error).message)
  }
})
