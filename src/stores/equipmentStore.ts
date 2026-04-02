import { create } from 'zustand';
import type {
  Equipment,
  EquipmentInsert,
  EquipmentUpdate,
  EquipmentHandoff,
  HandoffInsert,
  EquipmentCategory,
  EquipmentStatus,
} from '../types/database';
import * as equipmentService from '../services/equipment';

interface EquipmentState {
  items: Equipment[];
  selectedItem: Equipment | null;
  handoffHistory: EquipmentHandoff[];
  isLoading: boolean;
  error: string | null;

  // Filters
  searchQuery: string;
  categoryFilter: EquipmentCategory | null;
  statusFilter: EquipmentStatus | null;
  holderFilter: string | null;

  // Actions
  fetchEquipment: () => Promise<void>;
  fetchEquipmentById: (id: string) => Promise<void>;
  createEquipment: (item: EquipmentInsert) => Promise<Equipment>;
  updateEquipment: (id: string, updates: EquipmentUpdate) => Promise<void>;
  retireEquipment: (id: string) => Promise<void>;
  handoffEquipment: (handoff: HandoffInsert) => Promise<void>;
  fetchHandoffHistory: (equipmentId: string) => Promise<void>;

  setSearchQuery: (query: string) => void;
  setCategoryFilter: (category: EquipmentCategory | null) => void;
  setStatusFilter: (status: EquipmentStatus | null) => void;
  setHolderFilter: (holderId: string | null) => void;
  getFilteredItems: () => Equipment[];
}

export const useEquipmentStore = create<EquipmentState>()((set, get) => ({
  items: [],
  selectedItem: null,
  handoffHistory: [],
  isLoading: false,
  error: null,
  searchQuery: '',
  categoryFilter: null,
  statusFilter: null,
  holderFilter: null,

  fetchEquipment: async () => {
    set({ isLoading: true, error: null });
    try {
      const items = await equipmentService.getEquipment();
      set({ items, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  fetchEquipmentById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const item = await equipmentService.getEquipmentById(id);
      set({ selectedItem: item, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  createEquipment: async (item) => {
    set({ isLoading: true, error: null });
    try {
      const created = await equipmentService.createEquipment(item);
      set((state) => ({ items: [...state.items, created], isLoading: false }));
      return created;
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
      throw err;
    }
  },

  updateEquipment: async (id, updates) => {
    try {
      const updated = await equipmentService.updateEquipment(id, updates);
      set((state) => ({
        items: state.items.map((i) => (i.id === id ? updated : i)),
        selectedItem: state.selectedItem?.id === id ? updated : state.selectedItem,
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  retireEquipment: async (id) => {
    try {
      await equipmentService.retireEquipment(id);
      set((state) => ({
        items: state.items.filter((i) => i.id !== id),
        selectedItem: state.selectedItem?.id === id ? null : state.selectedItem,
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  handoffEquipment: async (handoff) => {
    try {
      const record = await equipmentService.handoffEquipment(handoff);
      // Refresh the equipment item to get updated holder
      const updated = await equipmentService.getEquipmentById(handoff.equipment_id);
      set((state) => ({
        items: state.items.map((i) => (i.id === handoff.equipment_id ? updated : i)),
        selectedItem: state.selectedItem?.id === handoff.equipment_id ? updated : state.selectedItem,
        handoffHistory: [record, ...state.handoffHistory],
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  fetchHandoffHistory: async (equipmentId) => {
    try {
      const history = await equipmentService.getHandoffHistory(equipmentId);
      set({ handoffHistory: history });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  setSearchQuery: (query) => set({ searchQuery: query }),
  setCategoryFilter: (category) => set({ categoryFilter: category }),
  setStatusFilter: (status) => set({ statusFilter: status }),
  setHolderFilter: (holderId) => set({ holderFilter: holderId }),

  getFilteredItems: () => {
    const { items, searchQuery, categoryFilter, statusFilter, holderFilter } = get();
    return equipmentService.filterEquipment(items, {
      search: searchQuery || undefined,
      category: categoryFilter ?? undefined,
      status: statusFilter ?? undefined,
      holderId: holderFilter ?? undefined,
    });
  },
}));
