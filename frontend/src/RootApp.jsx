import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

export function RootApp() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}
