import { useEquipmentStore } from '../../src/stores/equipmentStore';
import type { Equipment } from '../../src/types/database';

jest.mock('../../src/services/equipment', () => ({
  getEquipment: jest.fn(),
  getEquipmentById: jest.fn(),
  createEquipment: jest.fn(),
  updateEquipment: jest.fn(),
  retireEquipment: jest.fn(),
  handoffEquipment: jest.fn(),
  getHandoffHistory: jest.fn(),
  filterEquipment: jest.fn(),
}));

jest.mock('../../src/services/supabase', () => ({
  supabase: {},
}));

const equipService = jest.requireMock('../../src/services/equipment');

const mockItems: Equipment[] = [
  {
    id: '1', name: 'Mixer', description: null, category: 'Audio',
    photo_url: null, status: 'available', current_holder_id: null,
    created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: '2', name: 'Projector', description: null, category: 'Visual',
    photo_url: null, status: 'in_use', current_holder_id: 'u2',
    created_by: 'u1', created_at: '', updated_at: '',
  },
];

describe('EquipmentStore', () => {
  beforeEach(() => {
    useEquipmentStore.setState({
      items: [],
      selectedItem: null,
      handoffHistory: [],
      isLoading: false,
      error: null,
      searchQuery: '',
      categoryFilter: null,
      statusFilter: null,
      holderFilter: null,
    });
    jest.clearAllMocks();
  });

  it('fetchEquipment loads items', async () => {
    equipService.getEquipment.mockResolvedValue(mockItems);

    await useEquipmentStore.getState().fetchEquipment();

    expect(useEquipmentStore.getState().items).toHaveLength(2);
    expect(useEquipmentStore.getState().isLoading).toBe(false);
  });

  it('createEquipment adds item to state', async () => {
    const newItem = { ...mockItems[0], id: '3', name: 'New Mic' };
    equipService.createEquipment.mockResolvedValue(newItem);

    useEquipmentStore.setState({ items: mockItems });
    await useEquipmentStore.getState().createEquipment({
      name: 'New Mic', category: 'Audio', created_by: 'u1',
    });

    expect(useEquipmentStore.getState().items).toHaveLength(3);
  });

  it('retireEquipment removes item from state', async () => {
    equipService.retireEquipment.mockResolvedValue(undefined);
    useEquipmentStore.setState({ items: mockItems });

    await useEquipmentStore.getState().retireEquipment('1');

    expect(useEquipmentStore.getState().items).toHaveLength(1);
    expect(useEquipmentStore.getState().items[0].id).toBe('2');
  });

  it('fetchEquipmentById sets selectedItem', async () => {
    equipService.getEquipmentById.mockResolvedValue(mockItems[0]);

    await useEquipmentStore.getState().fetchEquipmentById('1');

    expect(useEquipmentStore.getState().selectedItem).toEqual(mockItems[0]);
  });

  it('setSearchQuery updates query', () => {
    useEquipmentStore.getState().setSearchQuery('mixer');
    expect(useEquipmentStore.getState().searchQuery).toBe('mixer');
  });

  it('setCategoryFilter updates filter', () => {
    useEquipmentStore.getState().setCategoryFilter('Audio');
    expect(useEquipmentStore.getState().categoryFilter).toBe('Audio');
  });

  it('setStatusFilter updates filter', () => {
    useEquipmentStore.getState().setStatusFilter('available');
    expect(useEquipmentStore.getState().statusFilter).toBe('available');
  });

  it('getFilteredItems calls filterEquipment with correct params', () => {
    useEquipmentStore.setState({
      items: mockItems,
      searchQuery: 'test',
      categoryFilter: 'Audio',
      statusFilter: 'available',
      holderFilter: null,
    });
    equipService.filterEquipment.mockReturnValue([mockItems[0]]);

    const result = useEquipmentStore.getState().getFilteredItems();

    expect(equipService.filterEquipment).toHaveBeenCalledWith(mockItems, {
      search: 'test',
      category: 'Audio',
      status: 'available',
      holderId: undefined,
    });
    expect(result).toHaveLength(1);
  });

  it('handoffEquipment updates item in state', async () => {
    const handoffRecord = { id: 'h1', equipment_id: '1', from_user_id: null, to_user_id: 'u2', notes: null, photo_url: null, handed_off_at: '' };
    const updatedItem = { ...mockItems[0], current_holder_id: 'u2', status: 'in_use' };

    equipService.handoffEquipment.mockResolvedValue(handoffRecord);
    equipService.getEquipmentById.mockResolvedValue(updatedItem);
    useEquipmentStore.setState({ items: mockItems });

    await useEquipmentStore.getState().handoffEquipment({
      equipment_id: '1',
      from_user_id: null,
      to_user_id: 'u2',
    });

    const state = useEquipmentStore.getState();
    const mixer = state.items.find((i) => i.id === '1');
    expect(mixer?.current_holder_id).toBe('u2');
    expect(state.handoffHistory).toHaveLength(1);
  });
});
