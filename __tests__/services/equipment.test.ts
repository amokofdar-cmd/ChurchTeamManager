import { filterEquipment } from '../../src/services/equipment';
import type { Equipment } from '../../src/types/database';

jest.mock('../../src/services/supabase', () => ({
  supabase: {},
}));

const mockItems: Equipment[] = [
  {
    id: '1', name: 'Yamaha Mixer', description: '12-channel mixer', category: 'Audio',
    photo_url: null, status: 'available', current_holder_id: null,
    created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: '2', name: 'Projector', description: 'Epson 4K', category: 'Visual',
    photo_url: null, status: 'in_use', current_holder_id: 'u2',
    created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: '3', name: 'Stage Lights', description: null, category: 'Lighting',
    photo_url: null, status: 'maintenance', current_holder_id: null,
    created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: '4', name: 'Mic Cable 10m', description: 'XLR cable', category: 'Cables',
    photo_url: null, status: 'available', current_holder_id: null,
    created_by: 'u1', created_at: '', updated_at: '',
  },
  {
    id: '5', name: 'Folding Chairs', description: '20 chairs', category: 'Furniture',
    photo_url: null, status: 'in_use', current_holder_id: 'u3',
    created_by: 'u1', created_at: '', updated_at: '',
  },
];

describe('Equipment Service - filterEquipment', () => {
  it('returns all items when no filters applied', () => {
    const result = filterEquipment(mockItems, {});
    expect(result).toHaveLength(5);
  });

  it('filters by category', () => {
    const result = filterEquipment(mockItems, { category: 'Audio' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Yamaha Mixer');
  });

  it('filters by status', () => {
    const result = filterEquipment(mockItems, { status: 'available' });
    expect(result).toHaveLength(2);
  });

  it('filters by holder', () => {
    const result = filterEquipment(mockItems, { holderId: 'u2' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Projector');
  });

  it('filters by search term in name', () => {
    const result = filterEquipment(mockItems, { search: 'mixer' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Yamaha Mixer');
  });

  it('filters by search term in description', () => {
    const result = filterEquipment(mockItems, { search: 'xlr' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Mic Cable 10m');
  });

  it('combines multiple filters', () => {
    const result = filterEquipment(mockItems, { status: 'in_use', category: 'Visual' });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Projector');
  });

  it('returns empty when no items match', () => {
    const result = filterEquipment(mockItems, { category: 'Other' });
    expect(result).toHaveLength(0);
  });
});
