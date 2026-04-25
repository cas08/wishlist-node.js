import type { ReactNode } from 'react';
import { Card, Stack, Title, Text } from '@mantine/core';

interface Props {
  title: string;
  description?: string;
  children: ReactNode;
}

export function Section({ title, description, children }: Props) {
  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Stack gap={2}>
          <Title order={3}>{title}</Title>
          {description && (
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          )}
        </Stack>
        {children}
      </Stack>
    </Card>
  );
}
