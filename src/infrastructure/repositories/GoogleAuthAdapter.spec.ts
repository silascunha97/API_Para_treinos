import { GoogleAuthAdapter } from './GoogleAuthAdapter';

// Moca a biblioteca do OAuth2Client do Google
jest.mock('google-auth-library', () => {
  return {
    OAuth2Client: jest.fn().mockImplementation(() => ({
      verifyIdToken: jest.fn().mockResolvedValue({
        getPayload: () => ({
          sub: 'google_12345',
          email: 'augusto@gmail.com',
          name: 'Augusto',
        }),
      }),
    })),
  };
});

describe('GoogleAuthAdapter', () => {
  let adapter: GoogleAuthAdapter;

  beforeEach(() => {
    adapter = new GoogleAuthAdapter('mock-client-id');
  });

  it('deve validar o token do Google e retornar os dados do perfil', async () => {
    const profile = await adapter.verifyIdToken('google_id_token_valido');

    expect(profile).toBeDefined();
    expect(profile.email).toBe('augusto@gmail.com');
    expect(profile.googleAccountId).toBe('google_12345');
  });
});