// CONN-3.1: a send that can never succeed as it is (a refused Composio key, a Gmail connection that cannot send here)
// pauses the campaign with the reason. Only ordinary failures are retried in the background.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ComposioError } from '../lib/composio.js';
import { classifySendError } from '../lib/outreach.js';

test('a refused Composio key pauses the campaign with a clear fix, instead of retrying', () => {
  const e = new ComposioError('Invalid API key', 401);
  assert.equal(e.code, 'composio_key');
  const v = classifySendError(e);
  assert.equal(v.kind, 'pause');
  assert.match(v.why, /COMPOSIO_API_KEY/);
  assert.equal(new ComposioError('Invalid API key', 403).code, 'composio_key', 'a 403 that names the key counts too');
});

test('a 403 about something else is not a key problem', () => {
  const e = new ComposioError('This connected account is not allowed for this action', 403);
  assert.equal(e.code, undefined);
  assert.equal(classifySendError(e).kind, 'retry');
});

test('a Gmail connection made through the Composio popup pauses with the reason to connect again with the key', () => {
  const e = new Error('Gmail connected through Composio’s sign-in can’t send email in this app.');
  e.code = 'email_path';
  const v = classifySendError(e);
  assert.equal(v.kind, 'pause');
  assert.match(v.why, /can’t send email/);
});

test('ordinary failures still retry, so a short network blip does not stop the campaign', () => {
  assert.equal(classifySendError(new Error('something odd happened')).kind, 'retry');
});
