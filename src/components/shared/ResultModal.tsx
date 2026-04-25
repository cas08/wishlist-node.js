import { Modal, Code, ScrollArea, Badge, Group, Text } from '@mantine/core';
import type { ApiResult } from '../../api/apiFetch.ts';

interface Props {
  opened: boolean;
  onClose: () => void;
  title: string;
  result: ApiResult<unknown> | null;
}

export function ResultModal({ opened, onClose, title, result }: Props) {
  return (
    <Modal opened={opened} onClose={onClose} title={title} size="lg" centered>
      {result ? (
        <>
          <Group gap="xs" mb="sm">
            <Badge color={result.ok ? 'teal' : 'red'} variant="filled">
              {result.ok ? 'OK' : 'ERROR'}
            </Badge>
            <Badge color="gray" variant="light">
              status {result.status}
            </Badge>
            {result.error && (
              <Text size="sm" c="red">
                {result.error}
              </Text>
            )}
          </Group>
          <ScrollArea.Autosize mah={420}>
            <Code block>
              {JSON.stringify(result.data, null, 2) || '(empty)'}
            </Code>
          </ScrollArea.Autosize>
        </>
      ) : (
        <Text size="sm" c="dimmed">
          No result yet.
        </Text>
      )}
    </Modal>
  );
}
