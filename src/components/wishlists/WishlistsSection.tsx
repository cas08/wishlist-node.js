import { useState } from 'react';
import {
  Button,
  FileInput,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Section } from '../shared/Section.tsx';
import { ResultModal } from '../shared/ResultModal.tsx';
import { apiFetch, type ApiResult } from '../../api/apiFetch.ts';

export function WishlistsSection() {
  const [title, setTitle] = useState('Birthday wishes');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>('PRIVATE');
  const [wishlistId, setWishlistId] = useState('');
  const [cover, setCover] = useState<File | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [result, setResult] = useState<ApiResult<unknown> | null>(null);
  const [opened, { open, close }] = useDisclosure(false);

  function show(t: string, r: ApiResult<unknown>) {
    setResTitle(t);
    setResult(r);
    open();
  }

  async function onList() {
    show('GET /wishlists', await apiFetch('/wishlists'));
  }

  async function onGet() {
    show(`GET /wishlists/${wishlistId}`, await apiFetch(`/wishlists/${wishlistId}`));
  }

  async function onCreate() {
    show('POST /wishlists', await apiFetch('/wishlists', {
      method: 'POST',
      body: { title, description: description || undefined, visibility },
    }));
  }

  async function onUpdate() {
    show(`PUT /wishlists/${wishlistId}`, await apiFetch(`/wishlists/${wishlistId}`, {
      method: 'PUT',
      body: { title, description: description || undefined, visibility },
    }));
  }

  async function onDelete() {
    show(`DELETE /wishlists/${wishlistId}`, await apiFetch(`/wishlists/${wishlistId}`, {
      method: 'DELETE',
    }));
  }

  async function onUploadCover() {
    if (!cover) {
      show('local', { ok: false, status: 0, data: null, error: 'Choose a cover image first' });
      return;
    }
    const fd = new FormData();
    fd.append('cover', cover);
    show(`POST /wishlists/${wishlistId}/cover`, await apiFetch(`/wishlists/${wishlistId}/cover`, {
      method: 'POST',
      body: fd,
    }));
  }

  async function onDeleteCover() {
    show(`DELETE /wishlists/${wishlistId}/cover`, await apiFetch(`/wishlists/${wishlistId}/cover`, {
      method: 'DELETE',
    }));
  }

  return (
    <Section title="Wishlists" description="Create, read, update, delete + cover upload">
      <Stack gap="sm">
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
          <Select
            label="Visibility"
            data={['PRIVATE', 'PUBLIC']}
            value={visibility}
            onChange={(v) => setVisibility((v as 'PUBLIC' | 'PRIVATE') || 'PRIVATE')}
          />
          <TextInput
            label="Wishlist ID"
            placeholder="uuid"
            value={wishlistId}
            onChange={(e) => setWishlistId(e.currentTarget.value)}
          />
        </SimpleGrid>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          autosize
          minRows={2}
        />
        <Group>
          <Button onClick={onList}>GET /wishlists</Button>
          <Button onClick={onCreate} variant="light">
            POST /wishlists
          </Button>
          <Button onClick={onGet} variant="light" disabled={!wishlistId}>
            GET /wishlists/:id
          </Button>
          <Button onClick={onUpdate} variant="light" disabled={!wishlistId}>
            PUT /wishlists/:id
          </Button>
          <Button onClick={onDelete} color="red" variant="light" disabled={!wishlistId}>
            DELETE /wishlists/:id
          </Button>
        </Group>
        <Group align="end">
          <FileInput
            label="Cover (jpeg/png)"
            accept="image/jpeg,image/png"
            value={cover}
            onChange={setCover}
            clearable
            style={{ flex: 1 }}
          />
          <Button onClick={onUploadCover} disabled={!wishlistId}>
            Upload cover
          </Button>
          <Button onClick={onDeleteCover} variant="light" color="red" disabled={!wishlistId}>
            Delete cover
          </Button>
        </Group>
      </Stack>
      <ResultModal opened={opened} onClose={close} title={resTitle} result={result} />
    </Section>
  );
}
