jest.mock('../../src/services/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

import {
  getSkillCatalog,
  addSkillToCatalog,
  updateCatalogItem,
  archiveCatalogItem,
  getFullCatalog,
} from '../../src/services/skills';
import { supabase } from '../../src/services/supabase';
import type { SkillCatalogItem } from '../../src/types/database';

const mockFrom = supabase.from as jest.Mock;

const sampleCatalogItem: SkillCatalogItem = {
  id: 'c1',
  name: 'Sound Board',
  category: 'Audio',
  description: 'Operate the sound mixing board',
  estimated_duration: 60,
  is_archived: false,
  created_at: '2026-01-01T00:00:00Z',
};

function makeChain(resolvedValue: unknown) {
  const chain: Record<string, jest.Mock> = {};
  const methods = ['select', 'insert', 'update', 'eq', 'order', 'single'];
  methods.forEach((m) => {
    chain[m] = jest.fn().mockReturnValue(chain);
  });
  // The last method called in each query returns a promise
  chain['order'] = jest.fn().mockResolvedValue(resolvedValue);
  chain['single'] = jest.fn().mockResolvedValue(resolvedValue);
  // But order may chain more eq calls before resolving, so eq needs to return chain
  chain['eq'] = jest.fn().mockReturnValue(chain);
  chain['select'] = jest.fn().mockReturnValue(chain);
  chain['insert'] = jest.fn().mockReturnValue(chain);
  chain['update'] = jest.fn().mockReturnValue(chain);
  return chain;
}

describe('getSkillCatalog', () => {
  it('filters out archived items by default', async () => {
    const chain = makeChain({ data: [sampleCatalogItem], error: null });
    mockFrom.mockReturnValue(chain);

    const result = await getSkillCatalog();

    expect(mockFrom).toHaveBeenCalledWith('skill_catalog');
    expect(chain['eq']).toHaveBeenCalledWith('is_archived', false);
    expect(result).toEqual([sampleCatalogItem]);
  });

  it('returns empty array when no items', async () => {
    const chain = makeChain({ data: null, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await getSkillCatalog();
    expect(result).toEqual([]);
  });

  it('throws on database error', async () => {
    const chain = makeChain({ data: null, error: new Error('DB error') });
    mockFrom.mockReturnValue(chain);

    await expect(getSkillCatalog()).rejects.toThrow('DB error');
  });
});

describe('addSkillToCatalog', () => {
  it('includes estimated_duration parameter when provided', async () => {
    const chain = makeChain({ data: sampleCatalogItem, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await addSkillToCatalog('Sound Board', 'Audio', 'Mix audio', 60);

    expect(chain['insert']).toHaveBeenCalledWith({
      name: 'Sound Board',
      category: 'Audio',
      description: 'Mix audio',
      estimated_duration: 60,
    });
    expect(result).toEqual(sampleCatalogItem);
  });

  it('sends null for estimated_duration when not provided', async () => {
    const chain = makeChain({ data: sampleCatalogItem, error: null });
    mockFrom.mockReturnValue(chain);

    await addSkillToCatalog('Sound Board', 'Audio');

    expect(chain['insert']).toHaveBeenCalledWith({
      name: 'Sound Board',
      category: 'Audio',
      description: null,
      estimated_duration: null,
    });
  });
});

describe('updateCatalogItem', () => {
  it('updates name, description, category, and estimated_duration', async () => {
    const updated = { ...sampleCatalogItem, name: 'Pro Sound Board', estimated_duration: 90 };
    const chain = makeChain({ data: updated, error: null });
    mockFrom.mockReturnValue(chain);

    const result = await updateCatalogItem('c1', {
      name: 'Pro Sound Board',
      estimated_duration: 90,
    });

    expect(mockFrom).toHaveBeenCalledWith('skill_catalog');
    expect(chain['update']).toHaveBeenCalledWith({ name: 'Pro Sound Board', estimated_duration: 90 });
    expect(chain['eq']).toHaveBeenCalledWith('id', 'c1');
    expect(result).toEqual(updated);
  });

  it('throws on database error', async () => {
    const chain = makeChain({ data: null, error: new Error('Update failed') });
    mockFrom.mockReturnValue(chain);

    await expect(updateCatalogItem('c1', { name: 'New Name' })).rejects.toThrow('Update failed');
  });
});

describe('archiveCatalogItem', () => {
  it('sets is_archived to true', async () => {
    const chain = makeChain({
      data: { ...sampleCatalogItem, is_archived: true },
      error: null,
    });
    mockFrom.mockReturnValue(chain);

    await archiveCatalogItem('c1');

    expect(chain['update']).toHaveBeenCalledWith(expect.objectContaining({ is_archived: true }));
    expect(chain['eq']).toHaveBeenCalledWith('id', 'c1');
  });
});

describe('getFullCatalog', () => {
  it('returns all items including archived', async () => {
    const archived = { ...sampleCatalogItem, id: 'c2', is_archived: true };
    const chain = makeChain({ data: [sampleCatalogItem, archived], error: null });
    mockFrom.mockReturnValue(chain);

    const result = await getFullCatalog();

    // Should NOT have eq('is_archived', false) filter
    expect(chain['eq']).not.toHaveBeenCalledWith('is_archived', false);
    expect(result).toHaveLength(2);
  });
});
