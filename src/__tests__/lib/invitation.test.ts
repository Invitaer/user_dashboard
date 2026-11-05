import { buildInvitationUrl, buildPreviewUrl } from '@/lib/invitation';

describe('buildInvitationUrl', () => {
  it('builds {base}/{slug}?uuid_guess={guestId} using the default base when the env var is unset', () => {
    expect(buildInvitationUrl('boda-susan-y-nacho-24-10-2027', 'guest-uuid')).toBe(
      'http://localhost:8095/boda-susan-y-nacho-24-10-2027?uuid_guess=guest-uuid',
    );
  });
});

describe('buildPreviewUrl', () => {
  it('builds the guest-less public page of the slug', () => {
    expect(buildPreviewUrl('xv-anos-areli-guzman-17-10-2029')).toBe(
      'http://localhost:8095/xv-anos-areli-guzman-17-10-2029',
    );
  });
});
