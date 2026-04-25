import {
  Avatar,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Stack,
  Text,
} from '@mantine/core';
import { useAuth } from '../../api/useAuth.tsx';
import { resolveAssetUrl } from '../../api/apiFetch.ts';

export function AuthBar() {
  const { user, loading, isAuthenticated, isOAuthUser, logout } = useAuth();

  if (loading) {
    return (
      <Card withBorder padding="md" radius="md">
        <Group gap="sm">
          <Loader size="sm" />
          <Text size="sm" c="dimmed">
            Checking session…
          </Text>
        </Group>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card
        withBorder
        padding="md"
        radius="md"
        style={{
          borderColor: 'var(--mantine-color-yellow-5)',
          borderWidth: 2,
        }}
      >
        <Group justify="space-between" wrap="nowrap">
          <Group gap="sm">
            <Avatar color="gray" radius="xl">
              ?
            </Avatar>
            <Stack gap={0}>
              <Text fw={600}>Not signed in</Text>
              <Text size="xs" c="dimmed">
                Log in or register below to use protected endpoints.
              </Text>
            </Stack>
          </Group>
          <Button variant="subtle" color="gray" disabled>
            Logout
          </Button>
        </Group>
      </Card>
    );
  }

  const avatar = resolveAssetUrl(user?.avatarUrl);

  return (
    <Card
      withBorder
      padding="md"
      radius="md"
      style={{
        borderColor: 'var(--mantine-color-teal-5)',
        borderWidth: 2,
      }}
    >
      <Group justify="space-between" wrap="nowrap">
        <Group gap="sm">
          <Avatar src={avatar} radius="xl" color="teal">
            {user!.name.slice(0, 1).toUpperCase()}
          </Avatar>
          <Stack gap={0}>
            <Group gap="xs">
              <Text fw={600}>{user!.name}</Text>
              <Badge color={user!.role === 'ADMIN' ? 'red' : 'blue'} size="sm">
                {user!.role}
              </Badge>
              {isOAuthUser && (
                <Badge color="grape" size="sm" variant="light">
                  Google OAuth
                </Badge>
              )}
            </Group>
            <Text size="xs" c="dimmed">
              {user!.email}
            </Text>
          </Stack>
        </Group>
        <Button variant="light" color="red" onClick={logout}>
          Logout
        </Button>
      </Group>
    </Card>
  );
}
