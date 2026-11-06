import { apiBaseUrl } from '@/lib/apiUrl';

describe('apiBaseUrl', () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    if (originalEnv === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalEnv;
  });

  it('uses NEXT_PUBLIC_API_URL when it is set', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.invitae.com';
    expect(apiBaseUrl({ protocol: 'http:', hostname: '192.168.68.73' })).toBe(
      'https://api.invitae.com',
    );
  });

  it('targets port 3000 on the host the dashboard was opened from', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    expect(apiBaseUrl({ protocol: 'http:', hostname: '192.168.68.73' })).toBe(
      'http://192.168.68.73:3000',
    );
  });

  it('keeps localhost when the dashboard is opened on localhost', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    expect(apiBaseUrl({ protocol: 'http:', hostname: 'localhost' })).toBe('http://localhost:3000');
  });

  it('defaults to the current window location', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    expect(apiBaseUrl()).toBe(`http://${window.location.hostname}:3000`);
  });
});
