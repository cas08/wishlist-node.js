import { useState } from 'react';
import {
  Badge,
  Button,
  Group,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Section } from '../shared/Section.tsx';
import { ResultModal } from '../shared/ResultModal.tsx';
import { apiFetch, type ApiResult } from '../../api/apiFetch.ts';

interface EnrichSuggestion {
  title: string;
  description: string | null;
  priceCents: number | null;
  currency: string | null;
  imageUrl: string | null;
  source?: 'ai' | 'fallback';
}

export function ItemsSection() {
  const [wishlistId, setWishlistId] = useState('');
  const [itemId, setItemId] = useState('');
  const [title, setTitle] = useState('Coffee machine');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [priceCents, setPriceCents] = useState<number | ''>(9900);
  const [currency, setCurrency] = useState('USD');
  const [priority, setPriority] = useState<number | ''>(3);
  const [resTitle, setResTitle] = useState('');
  const [result, setResult] = useState<ApiResult<unknown> | null>(null);
  const [opened, { open, close }] = useDisclosure(false);
  const [enriching, setEnriching] = useState(false);
  const [suggestedImageUrl, setSuggestedImageUrl] = useState<string | null>(null);
  const [enrichSource, setEnrichSource] = useState<'ai' | 'fallback' | null>(null);

  function show(t: string, r: ApiResult<unknown>) {
    setResTitle(t);
    setResult(r);
    open();
  }

  function payload() {
    return {
      title,
      description: description || undefined,
      url: url || undefined,
      priceCents: priceCents === '' ? undefined : Number(priceCents),
      currency: currency || undefined,
      priority: priority === '' ? undefined : Number(priority),
    };
  }

  async function onList() {
    show(`GET /wishlists/${wishlistId}/items`, await apiFetch(`/wishlists/${wishlistId}/items`));
  }

  async function onCreate() {
    show(`POST /wishlists/${wishlistId}/items`, await apiFetch(`/wishlists/${wishlistId}/items`, {
      method: 'POST',
      body: payload(),
    }));
  }

  async function onUpdate() {
    show(`PUT /items/${itemId}`, await apiFetch(`/items/${itemId}`, {
      method: 'PUT',
      body: payload(),
    }));
  }

  async function onDelete() {
    show(`DELETE /items/${itemId}`, await apiFetch(`/items/${itemId}`, { method: 'DELETE' }));
  }

  async function onEnrich() {
    if (!url) return;
    setEnriching(true);
    const res = await apiFetch<EnrichSuggestion>('/items/enrich', {
      method: 'POST',
      body: { url },
    });
    setEnriching(false);
    if (!res.ok || !res.data) {
      show('POST /items/enrich', res);
      return;
    }
    const s = res.data;
    setTitle(s.title);
    setDescription(s.description ?? '');
    setPriceCents(typeof s.priceCents === 'number' ? s.priceCents : '');
    setCurrency(s.currency ?? '');
    setSuggestedImageUrl(s.imageUrl);
    setEnrichSource(s.source ?? null);
  }

  return (
    <Section title="Wish Items" description="Per-wishlist items CRUD">
      <Stack gap="sm">
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            label="Wishlist ID"
            value={wishlistId}
            onChange={(e) => setWishlistId(e.currentTarget.value)}
          />
          <TextInput
            label="Item ID"
            value={itemId}
            onChange={(e) => setItemId(e.currentTarget.value)}
          />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
          <TextInput label="URL" value={url} onChange={(e) => setUrl(e.currentTarget.value)} />
          <TextInput
            label="Currency (ISO 4217)"
            value={currency}
            onChange={(e) => setCurrency(e.currentTarget.value.toUpperCase())}
            maxLength={3}
          />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NumberInput
            label="Price (cents)"
            value={priceCents}
            onChange={(v) => setPriceCents(typeof v === 'number' ? v : '')}
            min={0}
          />
          <NumberInput
            label="Priority (1..5)"
            value={priority}
            onChange={(v) => setPriority(typeof v === 'number' ? v : '')}
            min={1}
            max={5}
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
          <Button
            onClick={onEnrich}
            variant="gradient"
            gradient={{ from: 'grape', to: 'indigo' }}
            disabled={!url}
            loading={enriching}
          >
            ✨ Auto-fill from URL
          </Button>
          <Button onClick={onList} disabled={!wishlistId}>
            GET items
          </Button>
          <Button onClick={onCreate} variant="light" disabled={!wishlistId}>
            POST item
          </Button>
          <Button onClick={onUpdate} variant="light" disabled={!itemId}>
            PUT item
          </Button>
          <Button onClick={onDelete} color="red" variant="light" disabled={!itemId}>
            DELETE item
          </Button>
        </Group>
        {enrichSource && (
          <Group gap="sm" align="flex-start">
            {suggestedImageUrl && (
              <img
                src={suggestedImageUrl}
                alt="suggested"
                style={{
                  maxWidth: 120,
                  maxHeight: 120,
                  borderRadius: 8,
                  objectFit: 'cover',
                }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}
            <Stack gap={4}>
              {enrichSource === 'ai' ? (
                <Badge color="grape" variant="light">
                  ✨ Gemini AI
                </Badge>
              ) : (
                <Badge color="yellow" variant="light">
                  ⚠ Fallback (raw OG tags)
                </Badge>
              )}
              <Text size="xs" c="dimmed" maw={420}>
                {enrichSource === 'ai'
                  ? 'Gemini cleaned up the page metadata for you.'
                  : 'Gemini was unavailable, so values came straight from the page meta tags. Title may be messy and price/currency are often missing — fill them in manually.'}
              </Text>
            </Stack>
          </Group>
        )}
      </Stack>
      <ResultModal opened={opened} onClose={close} title={resTitle} result={result} />
    </Section>
  );
}
