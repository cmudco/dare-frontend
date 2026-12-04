import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from '@/redux/store'
import { FeedbackWidget } from '@/components/Feedback'
import Dashboard from '../pages/Dashboard'
import Files from '../pages/Files'
import VerifyCodeScreen from '../pages/VerifyCode'
import LoginScreen from '../pages/Login'
import SsoCallbackScreen from '../pages/SsoCallback'
import ForgotScreen from '../pages/ForgotPassword'
import RequestAccessScreen from '../pages/RequestAccess'
import SignupPendingScreen from '../pages/SignupPending'
import RegistrationScreen from '../pages/Registration'
import CoversationScreen from '../pages/Conversation/index.tsx'
import UserView from '../components/Layout/UserView'
import EmailConfirmationScreen from '../pages/EmailConfirmation'
import RouteListener from './RouteListener'
import ProtectedRoute from './ProtectedRoute'
import Help from '../pages/Help'
import UserGuide from '../pages/UserGuide'
import AccountSection from '@/pages/Settings/AccountSection'
import ChatSection from '@/pages/Settings/ChatSection'
import BackgroundModelsSection from '@/pages/Settings/BackgroundModelsSection'
import AppearanceSettings from '@/components/Settings/AppearanceSettings'
import DataAccountSettings from '@/components/Settings/DataAccountSettings'
import ResetPasswordScreen from '../pages/ResetPassword'
import ForgotPasswordSuccess from '../components/Success.tsx'
import VerifyEmailScreen from '@/components/Auth/VerifyEmail.tsx'
import Workflows from '@/pages/Workflows/index.tsx'
import WorkflowEditPage from '@/pages/Workflows/WorkflowEditPage.tsx'
import BillingScreen from '@/pages/Billing/index.tsx'
import MyGroups from '@/pages/MyGroups/index.tsx'
import OnboardingScreen from '@/pages/Onboarding/index.tsx'
import WorkflowCreatePage from '@/pages/Workflows/WorkflowCreatePage.tsx'
import Templates from '@/pages/Templates'
import SettingsLayout from '@/pages/Settings/SettingsLayout'
import LegacyIntegrationsRedirect from './LegacyIntegrationsRedirect'
import {
  AGENT_TEMPLATES_PATH,
  MEMORY_PATH,
  MY_GROUPS_PATH,
  PROMPT_TEMPLATES_PATH,
  SETTINGS_PATH,
  TEMPLATES_PATH,
} from './paths'
import ModelCards from '@/pages/ModelCards'
import MCPLayout from '@/pages/MCP/MCPLayout.tsx'
import MCPServerList from '@/pages/MCP/MCPServerList.tsx'
import MCPServerDetail from '@/pages/MCP/MCPServerDetail.tsx'
import MCPToolExecute from '@/pages/MCP/MCPToolExecute.tsx'
import MCPExecutionHistory from '@/pages/MCP/MCPExecutionHistory.tsx'
import MCPConnectionResult from '@/pages/MCP/MCPConnectionResult.tsx'
import MemoryScreen from '@/pages/Memory'
import ProjectsPage from '@/pages/Projects'
import KnowledgeGraphsPage from '@/pages/KnowledgeGraph'
import KnowledgeGraphDetail from '@/pages/KnowledgeGraph/GraphDetail'
import ProjectDetail from '@/pages/Projects/ProjectDetail'
import LandingPage from '../pages/Landing/LandingPage'
import AboutPage from '../pages/About/AboutPage'
import ResearchProjects from '../pages/Research/ResearchProjects'
import ResearchWorkspace from '../pages/Research/ResearchWorkspace'
import RunDetailPage from '../pages/Research/RunDetailPage'
import CreateProject from '../pages/Research/CreateProject'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useCanAccessResearch } from '@/hooks/useCanAccessResearch'
import { selectIsAssessmentLocked } from '@/redux/assessmentSlice'

const AppRoutes = () => {
  const { isAuthenticated } = useSelector((state: RootState) => state.user)
  const enableMcp = useFeatureFlag('enableMcp')
  const enableMemory = useFeatureFlag('enableMemory')
  const enableRag = useFeatureFlag('enableRag', true)
  const canAccessResearch = useCanAccessResearch()
  const assessmentLocked = useSelector(selectIsAssessmentLocked)

  return (
    <BrowserRouter>
      <RouteListener>
        {isAuthenticated && !assessmentLocked && <FeedbackWidget />}
        <Routes>
          <Route path='/login' element={<LoginScreen />} />
          <Route path='/sso/callback' element={<SsoCallbackScreen />} />
          <Route path='/request-access' element={<RequestAccessScreen />} />
          <Route path='/signup-pending' element={<SignupPendingScreen />} />
          <Route path='/register' element={<RegistrationScreen />} />
          <Route path='/users/confirm-email' element={<VerifyEmailScreen />} />
          <Route path='/forgot-password' element={<ForgotScreen />} />
          <Route
            path='/forgot-password-success'
            element={<ForgotPasswordSuccess />}
          />
          <Route path='/verify-code' element={<VerifyCodeScreen />} />
          <Route
            path='/password-reset/confirm/:uid/:token'
            element={<ResetPasswordScreen />}
          />
          <Route path='/confirmation' element={<EmailConfirmationScreen />} />

          <Route
            path='/onboarding'
            element={
              <ProtectedRoute>
                <OnboardingScreen />
              </ProtectedRoute>
            }
          />

          {/* Workflow builder pages - full canvas without header/sidebar */}
          <Route
            path='/workflows/create'
            element={
              <ProtectedRoute>
                <WorkflowCreatePage />
              </ProtectedRoute>
            }
          />
          <Route
            path='/workflows/:id/edit'
            element={
              <ProtectedRoute>
                <WorkflowEditPage />
              </ProtectedRoute>
            }
          />

          {/* Public marketing landing page */}
          <Route path='/' element={<LandingPage />} />

          {/* Public unified about page (mission + repositories + team) */}
          <Route path='/about' element={<AboutPage />} />

          {/* Repositories now live in a section of the about page */}
          <Route
            path='/repositories'
            element={<Navigate to='/about#repositories' replace />}
          />

          {canAccessResearch && (
            <>
              {/* Research project create/edit wizard — full canvas */}
              <Route
                path='/research/new'
                element={
                  <ProtectedRoute>
                    <CreateProject />
                  </ProtectedRoute>
                }
              />
              <Route
                path='/research/:projectId/edit'
                element={
                  <ProtectedRoute>
                    <CreateProject />
                  </ProtectedRoute>
                }
              />

              {/* Research workspace detail — full canvas (no header/sidebar) */}
              <Route
                path='/research/:projectId'
                element={
                  <ProtectedRoute>
                    <ResearchWorkspace />
                  </ProtectedRoute>
                }
              />
              {/* One run's full details — dedicated page */}
              <Route
                path='/research/:projectId/runs/:runId'
                element={
                  <ProtectedRoute>
                    <RunDetailPage />
                  </ProtectedRoute>
                }
              />
            </>
          )}

          {/* Protected console — pathless layout route wrapping the app */}
          <Route
            element={
              <ProtectedRoute>
                <UserView />
              </ProtectedRoute>
            }
          >
            <Route path='/conversation' element={<CoversationScreen />} />
            <Route path='/conversation/:id' element={<CoversationScreen />} />
            <Route path='/projects' element={<ProjectsPage />} />
            <Route path='/projects/:projectId' element={<ProjectDetail />} />
            <Route path='/dashboard' element={<Dashboard />} />
            {enableRag && (
              <>
                <Route path='/files' element={<Files />} />
                <Route
                  path='/knowledge-graphs'
                  element={<KnowledgeGraphsPage />}
                />
                <Route
                  path='/knowledge-graphs/:graphId'
                  element={<KnowledgeGraphDetail />}
                />
              </>
            )}
            <Route
              path={TEMPLATES_PATH}
              element={<Navigate to={PROMPT_TEMPLATES_PATH} replace />}
            />
            <Route path={`${TEMPLATES_PATH}/:tab`} element={<Templates />} />
            <Route
              path='/prompts'
              element={<Navigate to={PROMPT_TEMPLATES_PATH} replace />}
            />
            <Route
              path='/agents'
              element={<Navigate to={AGENT_TEMPLATES_PATH} replace />}
            />
            {canAccessResearch && (
              <Route path='/research' element={<ResearchProjects />} />
            )}
            <Route path='/workflows' element={<Workflows />} />
            <Route path={SETTINGS_PATH} element={<SettingsLayout />}>
              <Route index element={<AccountSection />} />
              <Route path='appearance' element={<AppearanceSettings />} />
              <Route path='chat' element={<ChatSection />} />
              <Route
                path='background-models'
                element={<BackgroundModelsSection />}
              />
              <Route path='data' element={<DataAccountSettings />} />
              {enableMemory && (
                <Route path='memory' element={<MemoryScreen />} />
              )}
              {enableMcp && (
                <Route path='integrations' element={<MCPLayout />}>
                  <Route index element={<MCPServerList />} />
                  <Route path=':serverSlug' element={<MCPServerDetail />} />
                  <Route
                    path=':serverSlug/tools/:toolName'
                    element={<MCPToolExecute />}
                  />
                  <Route path='history' element={<MCPExecutionHistory />} />
                </Route>
              )}
            </Route>
            <Route path='/help' element={<Help />} />
            <Route path='/help/user-guide' element={<UserGuide />} />
            <Route path='/help/user-guide/:topicId' element={<UserGuide />} />
            {/* OAuth callback landing — must stay OUTSIDE the enableMcp gate:
                the flag is false while still loading right after the redirect,
                which would drop the user on the 404 catch-all. */}
            <Route path='/mcp/callback' element={<MCPConnectionResult />} />
            <Route path='/mcp/*' element={<LegacyIntegrationsRedirect />} />
            <Route
              path='/profile'
              element={<Navigate to={SETTINGS_PATH} replace />}
            />
            <Route
              path='/memory'
              element={<Navigate to={MEMORY_PATH} replace />}
            />
            <Route path='/billing/' element={<BillingScreen />} />
            <Route path={MY_GROUPS_PATH} element={<MyGroups />} />
            {/* The page's address before it covered more than the wallet. */}
            <Route
              path='/group-wallet'
              element={<Navigate to={MY_GROUPS_PATH} replace />}
            />
          </Route>
          <Route path='/models/:slug' element={<ModelCards />} />
          <Route path='*' element={<div>404 - Page Not Found</div>} />
        </Routes>
      </RouteListener>
    </BrowserRouter>
  )
}

export default AppRoutes
