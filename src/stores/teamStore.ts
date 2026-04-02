import { create } from 'zustand';
import { useMemo } from 'react';
import type { Profile, Role } from '../types/database';
import * as profileService from '../services/profiles';

interface TeamState {
  members: Profile[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;

  fetchMembers: () => Promise<void>;
  updateMemberRole: (userId: string, role: Role) => Promise<void>;
  deactivateMember: (userId: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
}

export const useTeamStore = create<TeamState>()((set) => ({
  members: [],
  isLoading: false,
  error: null,
  searchQuery: '',

  fetchMembers: async () => {
    set({ isLoading: true, error: null });
    try {
      const members = await profileService.getActiveProfiles();
      set({ members, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  updateMemberRole: async (userId, role) => {
    try {
      const updated = await profileService.updateRole(userId, role);
      set((state) => ({
        members: state.members.map((m) => (m.id === userId ? updated : m)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deactivateMember: async (userId) => {
    try {
      await profileService.deactivateProfile(userId);
      set((state) => ({
        members: state.members.filter((m) => m.id !== userId),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  setSearchQuery: (query) => set({ searchQuery: query }),
}));

/** Derived selector hook: returns filtered members reactively via Zustand selectors + useMemo */
export function useFilteredMembers(): Profile[] {
  const members = useTeamStore((s) => s.members);
  const searchQuery = useTeamStore((s) => s.searchQuery);

  return useMemo(() => {
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);
}
