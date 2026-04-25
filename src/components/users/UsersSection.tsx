import { useRef, useState } from 'react';
import { Button, FileInput, Group, Stack, TextInput } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Section } from '../shared/Section.tsx';
import { ResultModal } from '../shared/ResultModal.tsx';
import { apiFetch, type ApiResult } from '../../api/apiFetch.ts';

export function UsersSection() {
  const [userId, setUserId] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [result, setResult] = useState<ApiResult<unknown> | null>(null);
  const [title, setTitle] = useState('');
  const [opened, { open, close }] = useDisclosure(false);
  const fileInput = useRef<HTMLButtonElement | null>(null);

  function show(t: string, r: ApiResult<unknown>) {
    setTitle(t);
    setResult(r);
    open();
  }

  async function onGetMe() {
    show('GET /users/me', await apiFetch('/users/me'));
  }

  async function onListUsers() {
    show('GET /users', await apiFetch('/users'));
  }

  async function onGetUser() {
    show(`GET /users/${userId}`, await apiFetch(`/users/${userId}`));
  }

  async function onUploadAvatar() {
    if (!avatar) {
      show('local', {
        ok: false,
        status: 0,
        data: null,
        error: 'Choose an image first',
      });
      return;
    }
    const fd = new FormData();
    fd.append('avatar', avatar);
    show('POST /users/me/avatar', await apiFetch('/users/me/avatar', { method: 'POST', body: fd }));
  }

  async function onDeleteAvatar() {
    show('DELETE /users/me/avatar', await apiFetch('/users/me/avatar', { method: 'DELETE' }));
  }

  return (
    <Section title="Users" description="/users/me, /users, /users/:id, avatar upload">
      <Stack gap="sm">
        <Group>
          <Button onClick={onGetMe}>GET /users/me</Button>
          <Button onClick={onListUsers} variant="light">
            GET /users (ADMIN)
          </Button>
        </Group>
        <Group align="end">
          <TextInput
            label="User ID"
            placeholder="uuid"
            value={userId}
            onChange={(e) => setUserId(e.currentTarget.value)}
            style={{ flex: 1 }}
          />
          <Button onClick={onGetUser} variant="light" disabled={!userId}>
            GET /users/:id (ADMIN)
          </Button>
        </Group>
        <Group align="end">
          <FileInput
            ref={fileInput}
            label="Avatar (jpeg/png)"
            accept="image/jpeg,image/png"
            value={avatar}
            onChange={setAvatar}
            clearable
            style={{ flex: 1 }}
          />
          <Button onClick={onUploadAvatar}>Upload avatar</Button>
          <Button onClick={onDeleteAvatar} color="red" variant="light">
            Delete avatar
          </Button>
        </Group>
      </Stack>
      <ResultModal opened={opened} onClose={close} title={title} result={result} />
    </Section>
  );
}
