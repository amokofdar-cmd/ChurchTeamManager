import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSkillStore } from '../stores/skillStore';
import type { Proficiency, SkillCategory, SkillCatalogItem, Skill } from '../types/database';

const PROFICIENCY_OPTIONS: Proficiency[] = ['can_do', 'can_help', 'cant_do'];

const proficiencyColors: Record<Proficiency, { bg: string; text: string; label: string }> = {
  can_do: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-700 dark:text-green-300', label: 'Can Do' },
  can_help: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300', label: 'Can Help' },
  cant_do: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-300', label: "Can't Do" },
};

interface TaskCapabilityPickerProps {
  userId: string;
  editable: boolean;
  onClose?: () => void;
}

interface CategorySection {
  category: SkillCategory;
  items: SkillCatalogItem[];
}

export function TaskCapabilityPicker({ userId, editable }: TaskCapabilityPickerProps) {
  const catalog = useSkillStore((s) => s.catalog);
  const memberSkills = useSkillStore((s) => s.memberSkills);
  const fetchCatalog = useSkillStore((s) => s.fetchCatalog);
  const fetchMemberSkills = useSkillStore((s) => s.fetchMemberSkills);
  const addSkillForMember = useSkillStore((s) => s.addSkillForMember);
  const removeSkillForMember = useSkillStore((s) => s.removeSkillForMember);
  const updateProficiency = useSkillStore((s) => s.updateProficiency);

  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([fetchCatalog(), fetchMemberSkills(userId)]);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [userId, fetchCatalog, fetchMemberSkills]);

  // Group catalog items by category
  const categorySections: CategorySection[] = (() => {
    const map = new Map<SkillCategory, SkillCatalogItem[]>();
    for (const item of catalog) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
  })();

  const getSkillForItem = useCallback(
    (itemName: string): Skill | undefined =>
      memberSkills.find((s) => s.skill_name === itemName && s.user_id === userId),
    [memberSkills, userId]
  );

  const toggleCategory = useCallback((category: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  }, []);


  const handleAdd = useCallback(
    async (item: SkillCatalogItem) => {
      if (!editable) return;
      setSaving(item.id);
      try {
        await addSkillForMember(userId, item.name, 'can_do');
        await fetchMemberSkills(userId);
      } catch (err) {
        console.warn('Skill operation failed:', (err as Error).message);
      } finally {
        setSaving(null);
      }
    },
    [editable, userId, addSkillForMember, fetchMemberSkills]
  );

  const handleRemove = useCallback(
    async (skill: Skill) => {
      if (!editable) return;
      setSaving(skill.id);
      try {
        await removeSkillForMember(skill.id);
        await fetchMemberSkills(userId);
      } catch (err) {
        console.warn('Skill operation failed:', (err as Error).message);
      } finally {
        setSaving(null);
      }
    },
    [editable, userId, removeSkillForMember, fetchMemberSkills]
  );

  const handleProficiencyChange = useCallback(
    async (skill: Skill, proficiency: Proficiency) => {
      if (!editable || skill.proficiency === proficiency) return;
      setSaving(skill.id);
      try {
        await updateProficiency(skill.id, proficiency);
        await fetchMemberSkills(userId);
      } catch (err) {
        console.warn('Skill operation failed:', (err as Error).message);
      } finally {
        setSaving(null);
      }
    },
    [editable, userId, updateProficiency, fetchMemberSkills]
  );

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center py-12">
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-3">Loading tasks...</Text>
      </View>
    );
  }

  if (catalog.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-12 px-6">
        <Ionicons name="list-outline" size={40} color="#9CA3AF" />
        <Text className="text-base text-gray-500 dark:text-gray-400 mt-3 text-center">
          No tasks in catalog yet. An admin can add tasks from the Tasks tab.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      {categorySections.map(({ category, items }) => {
        const isCollapsed = collapsedCategories.has(category);
        return (
          <View key={category} className="mb-2">
            {/* Category header */}
            <Pressable
              onPress={() => toggleCategory(category)}
              className="flex-row items-center justify-between px-4 py-3 bg-gray-100 dark:bg-gray-800"
              accessibilityRole="button"
              accessibilityLabel={`${isCollapsed ? 'Expand' : 'Collapse'} ${category} category`}
            >
              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                {category}
              </Text>
              <Ionicons
                name={isCollapsed ? 'chevron-down' : 'chevron-up'}
                size={18}
                color="#9CA3AF"
              />
            </Pressable>

            {/* Items */}
            {!isCollapsed &&
              items.map((item) => {
                const existingSkill = getSkillForItem(item.name);
                const hasCapability = !!existingSkill;
                const isSaving = saving === item.id || saving === existingSkill?.id;

                return (
                  <View
                    key={item.id}
                    className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-4 py-3"
                  >
                    <View className="flex-row items-center">
                      {/* Checkbox / toggle */}
                      {editable ? (
                        <Pressable
                          onPress={() =>
                            hasCapability
                              ? handleRemove(existingSkill!)
                              : handleAdd(item)
                          }
                          disabled={isSaving}
                          className="w-11 h-11 items-center justify-center mr-2"
                          accessibilityRole="checkbox"
                          accessibilityLabel={`${hasCapability ? 'Remove' : 'Add'} ${item.name}`}
                          accessibilityState={{ checked: hasCapability }}
                          hitSlop={4}
                        >
                          {isSaving ? (
                            <ActivityIndicator size="small" color="#4F46E5" />
                          ) : (
                            <Ionicons
                              name={hasCapability ? 'checkbox' : 'square-outline'}
                              size={24}
                              color={hasCapability ? '#4F46E5' : '#9CA3AF'}
                            />
                          )}
                        </Pressable>
                      ) : null}

                      {/* Task name and description */}
                      <View className="flex-1 mr-2">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-sm font-medium text-gray-900 dark:text-white">
                            {item.name}
                          </Text>
                          {existingSkill?.verified_at ? (
                            <View className="flex-row items-center gap-1 bg-indigo-50 dark:bg-indigo-900 px-1.5 py-0.5 rounded">
                              <Ionicons name="checkmark-circle" size={12} color="#4F46E5" />
                              <Text className="text-xs text-indigo-600 dark:text-indigo-300">
                                Verified
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        {item.description ? (
                          <Text
                            className="text-xs text-gray-500 dark:text-gray-400 mt-0.5"
                            numberOfLines={1}
                          >
                            {item.description}
                          </Text>
                        ) : null}
                      </View>

                      {/* Proficiency selector (only when has capability) */}
                      {hasCapability && editable ? (
                        <View className="flex-row gap-1">
                          {PROFICIENCY_OPTIONS.map((p) => {
                            const isSelected = existingSkill!.proficiency === p;
                            const colors = proficiencyColors[p];
                            return (
                              <Pressable
                                key={p}
                                onPress={() => handleProficiencyChange(existingSkill!, p)}
                                disabled={isSaving}
                                className={`px-2 py-1 rounded-full min-w-[44px] items-center ${
                                  isSelected ? colors.bg : 'bg-gray-50 dark:bg-gray-700'
                                }`}
                                accessibilityRole="button"
                                accessibilityLabel={`Set proficiency to ${p}`}
                              >
                                <Text
                                  className={`text-xs font-medium ${
                                    isSelected ? colors.text : 'text-gray-400 dark:text-gray-500'
                                  }`}
                                >
                                  {colors.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : hasCapability && !editable ? (
                        <View className={`px-2 py-1 rounded-full ${proficiencyColors[existingSkill!.proficiency].bg}`}>
                          <Text className={`text-xs font-medium ${proficiencyColors[existingSkill!.proficiency].text}`}>
                            {existingSkill!.proficiency}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              })}
          </View>
        );
      })}
    </ScrollView>
  );
}
