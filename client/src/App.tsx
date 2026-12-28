import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ChaptersPage } from './pages/ChaptersPage';
import { PracticePage } from './pages/PracticePage';
import { ExamPage } from './pages/ExamPage';
import { ReviewMistakesPage } from './pages/ReviewMistakesPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { SettingsPage } from './pages/SettingsPage';
import { UserManagementPortalPage } from './pages/UserManagementPortalPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-500 text-sm">
        Đang tải Triết Học Master...
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/admin-users" element={<UserManagementPortalPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="chapters" element={<ChaptersPage />} />
            <Route path="practice" element={<PracticePage />} />
            <Route path="exam" element={<ExamPage />} />
            <Route path="review-mistakes" element={<ReviewMistakesPage />} />
            <Route path="flashcards" element={<FlashcardsPage />} />
            <Route path="ai-tutor" element={<AiTutorPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="question-bank" element={<QuestionBankPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
