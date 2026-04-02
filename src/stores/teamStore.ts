import { create } from 'zustand';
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
  getFilteredMembers: () => Profile[];
}

export const useTeamStore = create<TeamState>()((set, get) => ({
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

  getFilteredMembers: () => {
    const { members, searchQuery } = get();
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  },
}));
