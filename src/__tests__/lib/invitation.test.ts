import { buildInvitationUrl, buildPreviewUrl } from '@/lib/invitation';

describe('buildInvitationUrl', () => {
  it('builds {base}/{slug}?uuid_guess={guestId} using the default base when the env var is unset', () => {
    expect(buildInvitationUrl('boda-susan-y-nacho-24-10-2027', 'guest-uuid')).toBe(
      'http://localhost:8095/boda-susan-y-nacho-24-10-2027?uuid_guess=guest-uuid',
    );
  });
});

describe('buildPreviewUrl', () => {
  it('builds the public page of the slug with a sample guest name, never a real guest id', () => {
    const url = new URL(buildPreviewUrl('xv-anos-areli-guzman-17-10-2029'));

    expect(url.origin + url.pathname).toBe('http://localhost:8095/xv-anos-areli-guzman-17-10-2029');
    expect(url.searchParams.get('preview_guest')).toBe('Fam. Lopez Garza');
    expect(url.searchParams.has('uuid_guess')).toBe(false);
  });

  it('targets the invitation site on the host the dashboard was opened from', () => {
    const url = new URL(
      buildPreviewUrl('xv-anos-areli-guzman-17-10-2029', { protocol: 'http:', hostname: '192.168.68.73' }),
    );

    expect(url.origin).toBe('http://192.168.68.73:8095');
  });

  it('uses NEXT_PUBLIC_INVITATION_URL when it is set', () => {
    process.env.NEXT_PUBLIC_INVITATION_URL = 'https://invitae.com';
    try {
      const url = new URL(
        buildPreviewUrl('xv-anos-areli-guzman-17-10-2029', { protocol: 'http:', hostname: '192.168.68.73' }),
      );
      expect(url.origin).toBe('https://invitae.com');
    } finally {
      delete process.env.NEXT_PUBLIC_INVITATION_URL;
    }
  });
});
