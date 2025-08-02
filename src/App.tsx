import React from 'react';
import { AuthProvider, useAuth } from '@/components/WebInterface/AuthProvider';
import { LoginForm } from '@/components/WebInterface/LoginForm';
import { Dashboard } from '@/components/WebInterface/Dashboard';

const AppContent: React.FC = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return <Dashboard />;
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App