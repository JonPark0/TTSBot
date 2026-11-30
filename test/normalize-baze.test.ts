import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { setTestEnv, installFetch, LOCAL_URL, BAZE_URL, type FetchState } from './helpers.ts';

// The rewrite through the Baze gateway (OpenAI-compatible), reusing the Gemini TTS key.
setTestEnv({ LOCAL_TTS_URL: LOCAL_URL, BAZE_API_KEY: 'baze-test-key', LLM_PROVIDER: 'baze' });
mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-11-30T01:00:00Z') });

const { initStore } = await import('../src/store.ts');
const { synthesize } = await import('../src/tts/index.ts');
const { normalizeState, probeNormalizer, normalizeCooldownReason, normalizeBackendLabel } = await import('../src/text/normalize.ts');
await initStore();

const state: FetchState = { baze: 'ok', local: 'ok', chat: 'ok' };
const calls = installFetch(state);
const lastLocalText = () => (calls.localBodies.at(-1) as { text: string }).text;

test('the probe and the rewrite go to the Baze chat endpoint with the Baze key', async () => {
  await probeNormalizer();
  assert.equal(normalizeState(), 'on');
  assert.equal(normalizeBackendLabel(), 'openai (baze.test), claude-haiku-5-5');

  await synthesize('ㅇㅋ 10분 뒤에 들어갈게', 'kr');
  assert.equal(lastLocalText(), 'ㅇㅋ 십 분 뒤에 들어갈게');
  assert.equal(calls.chat, 2);
  const body = calls.chatBodies[1];
  assert.equal(body.model, 'claude-haiku-5-5');
  assert.equal(body.messages[0].role, 'system');
  assert.ok(body.response_format);
  assert.equal(calls.bazeAuth, undefined, 'no Gemini TTS call was made');
  assert.ok(String(BAZE_URL).startsWith('https://baze.test'));
});

test('out of credit (402) reads the original and pauses the rewrite for 6 hours', async () => {
  state.chat = 402;
  await synthesize('3시 반', 'kr');
  assert.equal(lastLocalText(), '3시 반');
  assert.equal(normalizeState(), 'cooldown');
  assert.equal(normalizeCooldownReason(), '크레딧 또는 사용 한도 부족');

  state.chat = 'ok';
  mock.timers.tick(6 * 60 * 60_000 - 1000);
  assert.equal(normalizeState(), 'cooldown');
  mock.timers.tick(1000);
  assert.equal(normalizeState(), 'on');
});
