import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Alert,
  Pressable,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSkillStore } from '../../src/stores/skillStore';
import { useAuthStore } from '../../src/stores/authStore';
import { MasterTaskCard } from '../../src/components/MasterTaskCard';
import { EmptyState } from '../../src/components/EmptyState';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import type { SkillCatalogItem, SkillCategory } from '../../src/types/database';

const CATEGORIES: Array<SkillCategory | 'All'> = [
  'All',
  'Audio',
  'Visual',
  'Lighting',
  'Music',
  'Setup',
  'Technical',
];

interface TaskFormData {
  name: string;
  category: SkillCategory;
  description: string;
  estimatedDuration: string;
}

const DEFAULT_FORM: TaskFormData = {
  name: '',
  category: 'Audio',
  description: '',
  estimatedDuration: '',
};

export default function TasksScreen() {
  const catalog = useSkillStore((s) => s.catalog);
  const isLoading = useSkillStore((s) => s.isLoading);
  const fetchCatalog = useSkillStore((s) => s.fetchCatalog);
  const addToCatalog = useSkillStore((s) => s.addToCatalog);
  const updateCatalogItem = useSkillStore((s) => s.updateCatalogItem);
  const archiveCatalogItem = useSkillStore((s) => s.archiveCatalogItem);
  const profile = useAuthStore((s) => s.profile);
  const isAdmin = profile?.role === 'admin';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | 'All'>('All');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SkillCatalogItem | null>(null);
  const [form, setForm] = useState<TaskFormData>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const filteredCatalog = catalog.filter((item) => {
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.description ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const openAddModal = useCallback(() => {
    setEditingItem(null);
    setForm(DEFAULT_FORM);
    setShowModal(true);
  }, []);

  const openEditModal = useCallback((item: SkillCatalogItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      description: item.description ?? '',
      estimatedDuration: item.estimated_duration != null ? String(item.estimated_duration) : '',
    });
    setShowModal(true);
  }, []);

  const closeModal = useCallback(() => {
    setShowModal(false);
    setEditingItem(null);
    setForm(DEFAULT_FORM);
  }, []);

  const handleSave = useCallback(async () => {
    if (!form.name.trim()) {
      Alert.alert('Name required', 'Please enter a task name.');
      return;
    }
    const duration =
      form.estimatedDuration.trim() ? parseInt(form.estimatedDuration, 10) : null;
    if (form.estimatedDuration.trim() && (isNaN(duration!) || duration! <= 0)) {
      Alert.alert('Invalid duration', 'Please enter a valid number of minutes.');
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        await updateCatalogItem(editingItem.id, {
          name: form.name.trim(),
          category: form.category,
          description: form.description.trim() || null,
          estimated_duration: duration ?? null,
        });
      } else {
        await addToCatalog(
          form.name.trim(),
          form.category,
          form.description.trim() || undefined,
          duration ?? undefined
        );
      }
      closeModal();
    } catch {
      Alert.alert('Error', 'Failed to save task. Please try again.');
    } finally {
      setSaving(false);
    }
  }, [form, editingItem, updateCatalogItem, addToCatalog, closeModal]);

  const handleArchive = useCallback(
    (item: SkillCatalogItem) => {
      Alert.alert(
        'Archive Task',
        `Archive "${item.name}"? It will no longer appear in the task list.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Archive',
            style: 'destructive',
            onPress: async () => {
              try {
                await archiveCatalogItem(item.id);
              } catch {
                Alert.alert('Error', 'Failed to archive task.');
              }
            },
          },
        ]
      );
    },
    [archiveCatalogItem]
  );

  const renderItem = useCallback(
    ({ item }: { item: SkillCatalogItem }) => (
      <MasterTaskCard
        item={item}
        onEdit={() => openEditModal(item)}
        onArchive={() => handleArchive(item)}
        showActions={isAdmin}
      />
    ),
    [isAdmin, openEditModal, handleArchive]
  );

  const isFirstLoad = catalog.length === 0 && isLoading;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">Master Tasks</Text>
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            {filteredCatalog.length} task{filteredCatalog.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {/* Search */}
        <View className="flex-row items-center bg-white dark:bg-gray-800 rounded-xl px-4 min-h-[48px] border border-gray-200 dark:border-gray-700 mb-3">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            className="flex-1 ml-2 text-base text-gray-900 dark:text-white"
            placeholder="Search tasks..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
            accessibilityLabel="Search master tasks"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={12}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </View>

        {/* Category filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-1"
          contentContainerStyle={{ gap: 8 }}
        >
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                className={`px-4 h-9 rounded-full items-center justify-center ${
                  isActive
                    ? 'bg-indigo-600'
                    : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                }`}
                accessibilityRole="button"
                accessibilityLabel={`Filter by ${cat}`}
              >
                <Text
                  className={`text-sm font-medium ${
                    isActive ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      {isFirstLoad ? (
        <View className="px-4 pt-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : filteredCatalog.length === 0 && !isLoading ? (
        <EmptyState
          icon="list-outline"
          title={search || selectedCategory !== 'All' ? 'No matching tasks' : 'No master tasks yet'}
          description={
            search || selectedCategory !== 'All'
              ? 'Try adjusting your search or filter.'
              : 'Admins can add tasks that team members can claim as capabilities.'
          }
          actionLabel={isAdmin && !search && selectedCategory === 'All' ? 'Add Task' : undefined}
          onAction={isAdmin && !search && selectedCategory === 'All' ? openAddModal : undefined}
        />
      ) : (
        <FlatList
          data={filteredCatalog}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 100 }}
          refreshing={isLoading}
          onRefresh={fetchCatalog}
        />
      )}

      {/* FAB — admin only */}
      {isAdmin ? (
        <Pressable
          onPress={openAddModal}
          className="absolute bottom-8 right-6 w-14 h-14 rounded-full bg-indigo-600 items-center justify-center shadow-lg active:opacity-80"
          accessibilityLabel="Add master task"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={30} color="white" />
        </Pressable>
      ) : null}

      {/* Add / Edit Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end"
        >
          <View className="bg-white dark:bg-gray-800 rounded-t-3xl px-6 pt-6 pb-10 shadow-lg">
            {/* Modal header */}
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {editingItem ? 'Edit Task' : 'Add Task'}
              </Text>
              <Pressable
                onPress={closeModal}
                className="w-11 h-11 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700"
                accessibilityLabel="Close modal"
                accessibilityRole="button"
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </Pressable>
            </View>

            {/* Name */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Task Name <Text className="text-red-500">*</Text>
            </Text>
            <View className="bg-gray-100 dark:bg-gray-700 rounded-xl px-4 min-h-[48px] justify-center mb-4 border border-gray-200 dark:border-gray-600">
              <TextInput
                className="text-base text-gray-900 dark:text-white"
                placeholder="e.g. Sound Board Operation"
                placeholderTextColor="#9CA3AF"
                value={form.name}
                onChangeText={(text) => setForm((f) => ({ ...f, name: text }))}
                accessibilityLabel="Task name"
              />
            </View>

            {/* Category */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-4"
              contentContainerStyle={{ gap: 8 }}
            >
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => {
                const isSelected = form.category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setForm((f) => ({ ...f, category: cat as SkillCategory }))}
                    className={`px-4 h-9 rounded-full items-center justify-center ${
                      isSelected
                        ? 'bg-indigo-600'
                        : 'bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600'
                    }`}
                    accessibilityRole="button"
                    accessibilityLabel={`Select category ${cat}`}
                  >
                    <Text
                      className={`text-sm font-medium ${
                        isSelected ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Description */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </Text>
            <View className="bg-gray-100 dark:bg-gray-700 rounded-xl px-4 py-3 mb-4 border border-gray-200 dark:border-gray-600">
              <TextInput
                className="text-base text-gray-900 dark:text-white"
                placeholder="Optional description"
                placeholderTextColor="#9CA3AF"
                value={form.description}
                onChangeText={(text) => setForm((f) => ({ ...f, description: text }))}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                accessibilityLabel="Task description"
              />
            </View>

            {/* Estimated Duration */}
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Estimated Duration (minutes)
            </Text>
            <View className="bg-gray-100 dark:bg-gray-700 rounded-xl px-4 min-h-[48px] justify-center mb-6 border border-gray-200 dark:border-gray-600">
              <TextInput
                className="text-base text-gray-900 dark:text-white"
                placeholder="e.g. 15"
                placeholderTextColor="#9CA3AF"
                value={form.estimatedDuration}
                onChangeText={(text) => setForm((f) => ({ ...f, estimatedDuration: text }))}
                keyboardType="number-pad"
                accessibilityLabel="Estimated duration in minutes"
              />
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
              disabled={saving}
              className="h-12 bg-indigo-600 rounded-xl items-center justify-center active:opacity-80"
              accessibilityLabel="Save task"
              accessibilityRole="button"
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-base">
                  {editingItem ? 'Save Changes' : 'Add Task'}
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
