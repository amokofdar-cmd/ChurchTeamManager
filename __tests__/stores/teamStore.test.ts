import { renderHook } from '@testing-library/react-native';
import { useTeamStore, useFilteredMembers } from '../../src/stores/teamStore';
import type { Profile } from '../../src/types/database';

jest.mock('../../src/services/profiles', () => ({
  getActiveProfiles: jest.fn(),
  updateRole: jest.fn(),
  deactivateProfile: jest.fn(),
}));

jest.mock('../../src/services/supabase', () => ({
  supabase: {},
}));

const profileService = jest.requireMock('../../src/services/profiles');

const mockMembers: Profile[] = [
  { id: '1', full_name: 'Alice Admin', role: 'admin', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
  { id: '2', full_name: 'Bob Lead', role: 'lead', is_active: true, avatar_url: null, phone: '555-0001', push_token: null, created_at: '', updated_at: '' },
  { id: '3', full_name: 'Charlie Member', role: 'member', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
];

describe('TeamStore', () => {
  beforeEach(() => {
    useTeamStore.setState({
      members: [],
      isLoading: false,
      error: null,
      searchQuery: '',
    });
    jest.clearAllMocks();
  });

  it('fetchMembers loads active profiles', async () => {
    profileService.getActiveProfiles.mockResolvedValue(mockMembers);

    await useTeamStore.getState().fetchMembers();

    const state = useTeamStore.getState();
    expect(state.members).toHaveLength(3);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('useFilteredMembers returns all when no search query', () => {
    useTeamStore.setState({ members: mockMembers, searchQuery: '' });
    const { result } = renderHook(() => useFilteredMembers());
    expect(result.current).toHaveLength(3);
  });

  it('useFilteredMembers filters by name', () => {
    useTeamStore.setState({ members: mockMembers, searchQuery: 'alice' });
    const { result } = renderHook(() => useFilteredMembers());
    expect(result.current).toHaveLength(1);
    expect(result.current[0].full_name).toBe('Alice Admin');
  });

  it('useFilteredMembers filters by role', () => {
    useTeamStore.setState({ members: mockMembers, searchQuery: 'lead' });
    const { result } = renderHook(() => useFilteredMembers());
    expect(result.current).toHaveLength(1);
    expect(result.current[0].full_name).toBe('Bob Lead');
  });

  it('updateMemberRole updates the member in state', async () => {
    useTeamStore.setState({ members: mockMembers });
    const updatedProfile = { ...mockMembers[2], role: 'lead' as const };
    profileService.updateRole.mockResolvedValue(updatedProfile);

    await useTeamStore.getState().updateMemberRole('3', 'lead');

    const state = useTeamStore.getState();
    const charlie = state.members.find((m) => m.id === '3');
    expect(charlie?.role).toBe('lead');
  });

  it('deactivateMember removes member from state', async () => {
    useTeamStore.setState({ members: mockMembers });
    profileService.deactivateProfile.mockResolvedValue(undefined);

    await useTeamStore.getState().deactivateMember('3');

    const state = useTeamStore.getState();
    expect(state.members).toHaveLength(2);
    expect(state.members.find((m) => m.id === '3')).toBeUndefined();
  });

  it('setSearchQuery updates the query', () => {
    useTeamStore.getState().setSearchQuery('test');
    expect(useTeamStore.getState().searchQuery).toBe('test');
  });
});
