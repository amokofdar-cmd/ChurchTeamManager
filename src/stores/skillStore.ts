import { create } from 'zustand';
import type { Skill, SkillCatalogItem, SkillCatalogUpdate, Proficiency, FailoverSuggestion, SinglePointOfFailure, SkillCategory } from '../types/database';
import * as skillService from '../services/skills';

interface SkillState {
  catalog: SkillCatalogItem[];
  allSkills: Skill[];
  memberSkills: Skill[];
  failoverSuggestions: FailoverSuggestion[];
  spofs: SinglePointOfFailure[];
  isLoading: boolean;
  error: string | null;

  fetchCatalog: () => Promise<void>;
  addToCatalog: (name: string, category: SkillCategory, description?: string, estimatedDuration?: number | null) => Promise<void>;
  updateCatalogItem: (id: string, updates: SkillCatalogUpdate) => Promise<void>;
  archiveCatalogItem: (id: string) => Promise<void>;
  fetchAllSkills: () => Promise<void>;
  fetchMemberSkills: (userId: string) => Promise<void>;
  addSkill: (userId: string, skillName: string, proficiency: Proficiency) => Promise<void>;
  addSkillForMember: (userId: string, skillName: string, proficiency: Proficiency) => Promise<void>;
  updateProficiency: (skillId: string, proficiency: Proficiency) => Promise<void>;
  verifySkill: (skillId: string, verifiedBy: string) => Promise<void>;
  removeSkill: (skillId: string) => Promise<void>;
  removeSkillForMember: (skillId: string) => Promise<void>;
  setFailoverSuggestions: (suggestions: FailoverSuggestion[]) => void;
  setSPOFs: (spofs: SinglePointOfFailure[]) => void;
}

export const useSkillStore = create<SkillState>()((set) => ({
  catalog: [],
  allSkills: [],
  memberSkills: [],
  failoverSuggestions: [],
  spofs: [],
  isLoading: false,
  error: null,

  fetchCatalog: async () => {
    try {
      const catalog = await skillService.getSkillCatalog();
      set({ catalog });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  addToCatalog: async (name, category, description, estimatedDuration) => {
    try {
      const item = await skillService.addSkillToCatalog(name, category, description, estimatedDuration);
      set((s) => ({ catalog: [...s.catalog, item] }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateCatalogItem: async (id, updates) => {
    try {
      const updated = await skillService.updateCatalogItem(id, updates);
      set((s) => ({ catalog: s.catalog.map((item) => (item.id === id ? updated : item)) }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  archiveCatalogItem: async (id) => {
    try {
      await skillService.archiveCatalogItem(id);
      set((s) => ({ catalog: s.catalog.filter((item) => item.id !== id) }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  fetchAllSkills: async () => {
    set({ isLoading: true });
    try {
      const allSkills = await skillService.getAllSkills();
      set({ allSkills, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  fetchMemberSkills: async (userId) => {
    try {
      const memberSkills = await skillService.getMemberSkills(userId);
      set({ memberSkills });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  addSkill: async (userId, skillName, proficiency) => {
    try {
      const skill = await skillService.addSkill(userId, skillName, proficiency);
      set((s) => ({
        allSkills: [...s.allSkills, skill],
        memberSkills: [...s.memberSkills, skill],
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  addSkillForMember: async (userId, skillName, proficiency) => {
    try {
      const skill = await skillService.addSkill(userId, skillName, proficiency);
      set((s) => ({ allSkills: [...s.allSkills, skill] }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateProficiency: async (skillId, proficiency) => {
    try {
      const updated = await skillService.updateSkillProficiency(skillId, proficiency);
      set((s) => ({
        allSkills: s.allSkills.map((sk) => (sk.id === skillId ? updated : sk)),
        memberSkills: s.memberSkills.map((sk) => (sk.id === skillId ? updated : sk)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  verifySkill: async (skillId, verifiedBy) => {
    try {
      const verified = await skillService.verifySkill(skillId, verifiedBy);
      set((s) => ({
        allSkills: s.allSkills.map((sk) => (sk.id === skillId ? verified : sk)),
        memberSkills: s.memberSkills.map((sk) => (sk.id === skillId ? verified : sk)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  removeSkill: async (skillId) => {
    try {
      await skillService.removeSkill(skillId);
      set((s) => ({
        allSkills: s.allSkills.filter((sk) => sk.id !== skillId),
        memberSkills: s.memberSkills.filter((sk) => sk.id !== skillId),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  removeSkillForMember: async (skillId) => {
    try {
      await skillService.removeSkill(skillId);
      set((s) => ({ allSkills: s.allSkills.filter((sk) => sk.id !== skillId) }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  setFailoverSuggestions: (suggestions) => set({ failoverSuggestions: suggestions }),
  setSPOFs: (spofs) => set({ spofs }),
}));
