import { buildInvitationUrl } from '@/lib/invitation';

describe('buildInvitationUrl', () => {
  it('builds {base}/{slug}?guest={guestId} using the default base when the env var is unset', () => {
    expect(buildInvitationUrl('boda-susan-y-nacho-24-10-2027', 'guest-uuid')).toBe(
      'http://localhost:3030/boda-susan-y-nacho-24-10-2027?guest=guest-uuid',
    );
  });
});
