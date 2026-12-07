// @ts-expect-error Bun's test runner provides this module; extension builds do not include Bun types.
import { describe, expect, test } from 'bun:test';
import { createInviteUrl } from '@bsync/invite';
import { getPublicWebOrigin } from './public-web-origin';

describe('public web origin', () => {
  test('uses the configured local web origin for invite URLs', () => {
    const origin = getPublicWebOrigin('http://localhost:5173');
    expect(origin).toBe('http://localhost:5173');

    const invite = createInviteUrl(
      origin!,
      {
        v: 2,
        serverUrl: 'ws://localhost:8787',
        roomId: 'ROOM01',
        inviteToken: 'invite_token_00000001',
      },
      { allowLocal: true },
    );
    expect(invite).toStartWith('http://localhost:5173/invite#');
  });

  test('rejects malformed origins instead of silently choosing another one', () => {
    expect(getPublicWebOrigin('http://localhost:5173/invite')).toBeNull();
  });
});
