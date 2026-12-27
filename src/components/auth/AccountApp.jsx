import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { AppProvider } from '../../context/AppContext.jsx';

export default function AccountApp() {
  const { user } = useAuth();
  return (
    <AppProvider key={user.id}>
      <Outlet />
    </AppProvider>
  );
}
