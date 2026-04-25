import { useState } from 'react';
import { Button, Group, Stack, TextInput } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Section } from '../shared/Section.tsx';
import { ResultModal } from '../shared/ResultModal.tsx';
import { apiFetch, type ApiResult } from '../../api/apiFetch.ts';

export function ReservationsSection() {
  const [wishItemId, setWishItemId] = useState('');
  const [reservationId, setReservationId] = useState('');
  const [resTitle, setResTitle] = useState('');
  const [result, setResult] = useState<ApiResult<unknown> | null>(null);
  const [opened, { open, close }] = useDisclosure(false);

  function show(t: string, r: ApiResult<unknown>) {
    setResTitle(t);
    setResult(r);
    open();
  }

  async function onList() {
    show('GET /reservations', await apiFetch('/reservations'));
  }

  async function onCreate() {
    show('POST /reservations', await apiFetch('/reservations', {
      method: 'POST',
      body: { wishItemId },
    }));
  }

  async function onFulfill() {
    show(`POST /reservations/${reservationId}/fulfill`, await apiFetch(`/reservations/${reservationId}/fulfill`, {
      method: 'POST',
    }));
  }

  async function onCancel() {
    show(`POST /reservations/${reservationId}/cancel`, await apiFetch(`/reservations/${reservationId}/cancel`, {
      method: 'POST',
    }));
  }

  return (
    <Section title="Reservations" description="Create / fulfill / cancel (transactional)">
      <Stack gap="sm">
        <Group grow>
          <TextInput
            label="WishItem ID"
            value={wishItemId}
            onChange={(e) => setWishItemId(e.currentTarget.value)}
          />
          <TextInput
            label="Reservation ID"
            value={reservationId}
            onChange={(e) => setReservationId(e.currentTarget.value)}
          />
        </Group>
        <Group>
          <Button onClick={onList}>GET /reservations</Button>
          <Button onClick={onCreate} variant="light" disabled={!wishItemId}>
            POST /reservations
          </Button>
          <Button onClick={onFulfill} variant="light" disabled={!reservationId}>
            Fulfill
          </Button>
          <Button onClick={onCancel} color="red" variant="light" disabled={!reservationId}>
            Cancel
          </Button>
        </Group>
      </Stack>
      <ResultModal opened={opened} onClose={close} title={resTitle} result={result} />
    </Section>
  );
}
