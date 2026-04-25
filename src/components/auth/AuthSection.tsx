import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Group,
  PasswordInput,
  TextInput,
  Stack,
  SimpleGrid,
  Text,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Section } from '../shared/Section.tsx';
import { ResultModal } from '../shared/ResultModal.tsx';
import {
  API,
  apiFetch,
  setToken,
  type ApiResult,
} from '../../api/apiFetch.ts';
import { useAuth } from '../../api/useAuth.tsx';

export function AuthSection() {
  const { isAuthenticated, isOAuthUser, user, logout, refresh } = useAuth();

  const [name, setName] = useState('Alice');
  const [email, setEmail] = useState('alice@example.com');
  const [password, setPassword] = useState('password123');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('password123');
  const [modalTitle, setModalTitle] = useState('');
  const [result, setResult] = useState<ApiResult<unknown> | null>(null);
  const [opened, { open, close }] = useDisclosure(false);

  function show(title: string, res: ApiResult<unknown>) {
    setModalTitle(title);
    setResult(res);
    open();
  }

  async function onRegister() {
    const res = await apiFetch<{ token: string }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    if (res.ok && res.data?.token) {
      setToken(res.data.token);
      await refresh();
    }
    show('POST /auth/register', res);
  }

  async function onLogin() {
    const res = await apiFetch<{ token: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (res.ok && res.data?.token) {
      setToken(res.data.token);
      await refresh();
    }
    show('POST /auth/login', res);
  }

  async function onRequestReset() {
    const res = await apiFetch('/auth/request-password-reset', {
      method: 'POST',
      body: { email },
    });
    show('POST /auth/request-password-reset', res);
  }

  async function onResetPassword() {
    const res = await apiFetch('/auth/reset-password', {
      method: 'POST',
      body: { token: resetToken, password: newPassword },
    });
    show('POST /auth/reset-password', res);
  }

  function onGoogle() {
    window.location.href = `${API}/auth/google`;
  }

  const passwordResetHidden = isOAuthUser;

  return (
    <Section
      title="Auth"
      description="/auth/register, /login, /request-password-reset, /reset-password, /google"
    >
      <Stack gap="sm">
        {isAuthenticated ? (
          <Alert color="teal" variant="light" title="You are signed in">
            <Group gap="xs">
              <Text size="sm">
                Signed in as <b>{user!.email}</b>
              </Text>
              <Badge size="sm" color={user!.role === 'ADMIN' ? 'red' : 'blue'}>
                {user!.role}
              </Badge>
              {isOAuthUser && (
                <Badge size="sm" color="grape" variant="light">
                  Google OAuth
                </Badge>
              )}
            </Group>
            <Group mt="sm">
              <Button variant="light" color="red" onClick={logout}>
                Logout
              </Button>
            </Group>
          </Alert>
        ) : (
          <>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <TextInput
                label="Name"
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
              />
              <TextInput
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
              />
              <PasswordInput
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
              />
            </SimpleGrid>
            <Group>
              <Button onClick={onRegister}>Register</Button>
              <Button onClick={onLogin} variant="light">
                Login
              </Button>
              <Button
                onClick={logout}
                variant="subtle"
                color="gray"
                disabled
                title="You are not signed in"
              >
                Logout
              </Button>
              <Button onClick={onGoogle} variant="outline">
                Google OAuth
              </Button>
            </Group>
          </>
        )}

        {passwordResetHidden ? (
          <Alert color="grape" variant="light" title="Password reset not available">
            <Text size="sm">
              You signed in with <b>Google OAuth</b>, so there is no local password to reset.
              Manage your account through your Google account settings.
            </Text>
          </Alert>
        ) : (
          <>
            <Text size="sm" c="dimmed" fw={500} mt="sm">
              Password reset (public endpoints)
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <TextInput
                label="Reset token"
                value={resetToken}
                onChange={(e) => setResetToken(e.currentTarget.value)}
              />
              <PasswordInput
                label="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.currentTarget.value)}
              />
            </SimpleGrid>
            <Group>
              <Button onClick={onRequestReset} variant="light">
                Request password reset
              </Button>
              <Button onClick={onResetPassword} variant="light">
                Reset password
              </Button>
            </Group>
          </>
        )}
      </Stack>
      <ResultModal opened={opened} onClose={close} title={modalTitle} result={result} />
    </Section>
  );
}
