import { useEffect } from 'react';
import { Container, Stack, Title, Text } from '@mantine/core';
import { AuthSection } from './components/auth/AuthSection.tsx';
import { UsersSection } from './components/users/UsersSection.tsx';
import { WishlistsSection } from './components/wishlists/WishlistsSection.tsx';
import { ItemsSection } from './components/items/ItemsSection.tsx';
import { ReservationsSection } from './components/reservations/ReservationsSection.tsx';
import { AuthBar } from './components/shared/AuthBar.tsx';
import { AuthProvider } from './api/useAuth.tsx';
import { setToken } from './api/apiFetch.ts';

function App() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      setToken(token);
      if (window.opener) {
        try {
          window.opener.postMessage({ type: 'oauth-token', token }, '*');
          window.close();
          return;
        } catch {
          /* ignore */
        }
      }
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <AuthProvider>
      <Container size="md" py="xl">
        <Stack gap="xl">
          <Stack gap={4}>
            <Title order={1}>Wishlist Management System</Title>
            <Text c="dimmed" size="sm">
              API playground
            </Text>
          </Stack>
          <AuthBar />
          <AuthSection />
          <UsersSection />
          <WishlistsSection />
          <ItemsSection />
          <ReservationsSection />
        </Stack>
      </Container>
    </AuthProvider>
  );
}

export default App;
