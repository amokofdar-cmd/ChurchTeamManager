jest.mock('../../src/services/supabase', () => {
  const mockAuth = {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    signOut: jest.fn(),
    resetPasswordForEmail: jest.fn(),
    getSession: jest.fn(),
    getUser: jest.fn(),
  };

  const mockFrom = jest.fn().mockReturnValue({
    insert: jest.fn().mockResolvedValue({ error: null }),
  });

  return {
    supabase: {
      auth: mockAuth,
      from: mockFrom,
    },
  };
});

import { signUp, signIn, signOut, resetPassword, getSession, getCurrentUser } from '../../src/services/auth';
const { supabase } = jest.requireMock('../../src/services/supabase');

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('creates user via supabase auth (profile created by DB trigger)', async () => {
      const mockUser = { id: 'user-123' };
      supabase.auth.signUp.mockResolvedValue({
        data: { user: mockUser, session: {} },
        error: null,
      });

      const result = await signUp('test@test.com', 'password', 'Test User');

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'test@test.com',
        password: 'password',
        options: { data: { full_name: 'Test User' } },
      });
      // Profile is created by handle_new_user trigger, NOT by client insert
      expect(supabase.from).not.toHaveBeenCalled();
      expect(result.user).toEqual(mockUser);
    });

    it('throws on auth error', async () => {
      supabase.auth.signUp.mockResolvedValue({
        data: { user: null },
        error: new Error('Email taken'),
      });

      await expect(signUp('taken@test.com', 'pass', 'Name')).rejects.toThrow('Email taken');
    });
  });

  describe('signIn', () => {
    it('returns session on success', async () => {
      const mockData = { session: { access_token: 'tok' }, user: { id: '1' } };
      supabase.auth.signInWithPassword.mockResolvedValue({ data: mockData, error: null });

      const result = await signIn('test@test.com', 'password');
      expect(result).toEqual(mockData);
    });

    it('throws on invalid credentials', async () => {
      supabase.auth.signInWithPassword.mockResolvedValue({
        data: null,
        error: new Error('Invalid login'),
      });

      await expect(signIn('bad@test.com', 'wrong')).rejects.toThrow('Invalid login');
    });
  });

  describe('signOut', () => {
    it('calls supabase signOut', async () => {
      supabase.auth.signOut.mockResolvedValue({ error: null });
      await signOut();
      expect(supabase.auth.signOut).toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    it('sends reset email', async () => {
      supabase.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
      await resetPassword('test@test.com');
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('test@test.com', {
        redirectTo: 'churchteam://reset-password',
      });
    });
  });

  describe('getSession', () => {
    it('returns current session', async () => {
      const mockSession = { access_token: 'tok' };
      supabase.auth.getSession.mockResolvedValue({ data: { session: mockSession }, error: null });

      const session = await getSession();
      expect(session).toEqual(mockSession);
    });
  });

  describe('getCurrentUser', () => {
    it('returns current user', async () => {
      const mockUser = { id: 'user-1', email: 'test@test.com' };
      supabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });

      const user = await getCurrentUser();
      expect(user).toEqual(mockUser);
    });
  });
});
