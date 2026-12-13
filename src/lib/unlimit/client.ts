import 'server-only';
import { z } from 'zod';
import {
  readUnlimitRedirect, unlimitEndpoint, unlimitOrderId, unlimitPaymentId, verifyUnlimitPayment,
} from './protocol.ts';

type Terminal = { environment: 'sandbox' | 'production'; code: string; password: string };

export function getUnlimitTerminal(env = process.env): Terminal | null {
  const environment = env.CITAFUEGO_UNLIMIT_ENVIRONMENT;
  const code = env.CITAFUEGO_UNLIMIT_TERMINAL_CODE?.trim();
  const password = env.CITAFUEGO_UNLIMIT_TERMINAL_PASSWORD;
  if ((environment !== 'sandbox' && environment !== 'production') || !code || !password) return null;
  return { environment, code, password };
}

async function requestJson(endpoint: string, path: string, options: RequestInit, fetcher: typeof fetch) {
  const reply = await fetcher(endpoint + path, { ...options, cache: 'no-store',
    redirect: 'error', signal: AbortSignal.timeout(12_000) });
  if (!reply.ok) throw new Error('unlimit_request_failed');
  return reply.json() as Promise<unknown>;
}

async function authenticate(terminal: Terminal, endpoint: string, fetcher: typeof fetch) {
  const body = new URLSearchParams({
    grant_type: 'password', terminal_code: terminal.code, password: terminal.password,
  });
  const token = z.object({ access_token: z.string().min(1) }).parse(
    await requestJson(endpoint, '/api/auth/token', { method: 'POST', body }, fetcher),
  );
  return { Authorization: 'Bearer ' + token.access_token, Accept: 'application/json' };
}

const hostedOrder = z.object({
  orderId: unlimitOrderId, attemptId: z.string().uuid(),
  email: z.string().email().max(254), amountMinor: z.number().int().min(500).max(100_000_000),
});

export async function createUnlimitHostedPayment(
  terminal: Terminal, order: z.input<typeof hostedOrder>, fetcher = fetch,
) {
  const input = hostedOrder.parse(order);
  const endpoint = unlimitEndpoint(terminal.environment);
  const headers = await authenticate(terminal, endpoint, fetcher);
  const response = z.object({
    redirect_url: z.string().url(),
    payment_data: z.object({ id: unlimitPaymentId }).optional(),
  }).parse(await requestJson(endpoint, '/api/payments', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      request: { id: input.attemptId, time: new Date().toISOString() },
      merchant_order: { id: input.orderId, description: 'CitaFuego Shop' },
      payment_method: 'BANKCARD',
      customer: { email: input.email },
      payment_data: { amount: (input.amountMinor / 100).toFixed(2), currency: 'PEN' },
    }),
  }, fetcher));
  return { redirectUrl: readUnlimitRedirect(response.redirect_url, endpoint), paymentId: response.payment_data?.id };
}

export async function lookUpUnlimitPayment(
  terminal: Terminal, expected: { paymentId: string; orderId: string; amountMinor: number }, fetcher = fetch,
) {
  const paymentId = unlimitPaymentId.parse(expected.paymentId);
  const endpoint = unlimitEndpoint(terminal.environment);
  const headers = await authenticate(terminal, endpoint, fetcher);
  return verifyUnlimitPayment(await requestJson(endpoint, '/api/payments/' + paymentId, { headers }, fetcher), expected);
}
