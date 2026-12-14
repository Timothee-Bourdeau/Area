import { useCallback, useState } from 'react';
import AreaBuilder from './components/AreaBuilder';
import AuthPage from './components/AuthPage';

const TOKEN_KEY = 'area.web.token';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));

  const authenticate = useCallback((authToken: string) => {
    localStorage.setItem(TOKEN_KEY, authToken);
    setToken(authToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);

  if (!token) {
    return <AuthPage onAuthenticated={authenticate} />;
  }

  return <AreaBuilder token={token} onLogout={logout} />;
}

export default App;
