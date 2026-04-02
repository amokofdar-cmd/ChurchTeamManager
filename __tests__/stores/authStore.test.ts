import { useAuthStore } from '../../src/stores/authStore';

// Mock supabase services
jest.mock('../../src/services/auth', () => ({
  signUp: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  getSession: jest.fn(),
}));

jest.mock('../../src/services/profiles', () => ({
  getProfile: jest.fn(),
}));

jest.mock('../../src/services/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn().mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } }),
      startAutoRefresh: jest.fn(),
      stopAutoRefresh: jest.fn(),
    },
  },
}));

const authService = jest.requireMock('../../src/services/auth');
const profileService = jest.requireMock('../../src/services/profiles');

describe('AuthStore', () => {
  beforeEach(() => {
    // Reset store state between tests
    useAuthStore.setState({
      session: null,
      profile: null,
      isLoading: false,
      isInitialized: false,
      error: null,
    });
    jest.clearAllMocks();
  });

  it('starts with no session and not initialized', () => {
    const state = useAuthStore.getState();
    expect(state.session).toBeNull();
    expect(state.profile).toBeNull();
    expect(state.isInitialized).toBe(false);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('signIn sets session and profile on success', async () => {
    const mockSession = { user: { id: 'user-1' }, access_token: 'token' };
    const mockProfile = { id: 'user-1', full_name: 'Test User', role: 'member' };

    authService.signIn.mockResolvedValue({ session: mockSession });
    profileService.getProfile.mockResolvedValue(mockProfile);

    await useAuthStore.getState().signIn('test@test.com', 'password');

    const state = useAuthStore.getState();
    expect(state.session).toEqual(mockSession);
    expect(state.profile).toEqual(mockProfile);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('signIn sets error on failure', async () => {
    authService.signIn.mockRejectedValue(new Error('Invalid credentials'));

    await expect(
      useAuthStore.getState().signIn('bad@test.com', 'wrong')
    ).rejects.toThrow('Invalid credentials');

    const state = useAuthStore.getState();
    expect(state.session).toBeNull();
    expect(state.error).toBe('Invalid credentials');
    expect(state.isLoading).toBe(false);
  });

  it('signUp creates session and profile on success', async () => {
    const mockSession = { user: { id: 'user-2' }, access_token: 'token' };
    const mockProfile = { id: 'user-2', full_name: 'New User', role: 'member' };

    authService.signUp.mockResolvedValue({ session: mockSession });
    profileService.getProfile.mockResolvedValue(mockProfile);

    await useAuthStore.getState().signUp('new@test.com', 'password', 'New User');

    const state = useAuthStore.getState();
    expect(state.session).toEqual(mockSession);
    expect(state.profile).toEqual(mockProfile);
    expect(state.isLoading).toBe(false);
  });

  it('signOut clears session and profile', async () => {
    // Set up initial state
    useAuthStore.setState({
      session: { user: { id: 'user-1' } } as never,
      profile: { id: 'user-1', full_name: 'Test' } as never,
    });

    authService.signOut.mockResolvedValue(undefined);

    await useAuthStore.getState().signOut();

    const state = useAuthStore.getState();
    expect(state.session).toBeNull();
    expect(state.profile).toBeNull();
  });

  it('clearError resets error to null', () => {
    useAuthStore.setState({ error: 'Some error' });
    useAuthStore.getState().clearError();
    expect(useAuthStore.getState().error).toBeNull();
  });

  it('initialize sets isInitialized to true even if no session', async () => {
    authService.getSession.mockResolvedValue(null);

    await useAuthStore.getState().initialize();

    expect(useAuthStore.getState().isInitialized).toBe(true);
    expect(useAuthStore.getState().session).toBeNull();
  });

  it('initialize loads profile when session exists', async () => {
    const mockSession = { user: { id: 'user-1' }, access_token: 'token' };
    const mockProfile = { id: 'user-1', full_name: 'Existing User', role: 'admin' };

    authService.getSession.mockResolvedValue(mockSession);
    profileService.getProfile.mockResolvedValue(mockProfile);

    await useAuthStore.getState().initialize();

    const state = useAuthStore.getState();
    expect(state.isInitialized).toBe(true);
    expect(state.session).toEqual(mockSession);
    expect(state.profile).toEqual(mockProfile);
  });
});
