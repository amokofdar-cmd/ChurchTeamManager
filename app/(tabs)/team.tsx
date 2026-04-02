import { useCallback, useEffect, useMemo } from 'react';
import { View, Text, FlatList, TextInput, Alert, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTeamStore, useFilteredMembers } from '../../src/stores/teamStore';
import { useAuthStore } from '../../src/stores/authStore';
import { MemberCard } from '../../src/components/MemberCard';
import { EmptyState } from '../../src/components/EmptyState';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import type { Profile, Role } from '../../src/types/database';

export default function TeamScreen() {
  const fetchMembers = useTeamStore((s) => s.fetchMembers);
  const isLoading = useTeamStore((s) => s.isLoading);
  const members = useTeamStore((s) => s.members);
  const searchQuery = useTeamStore((s) => s.searchQuery);
  const setSearchQuery = useTeamStore((s) => s.setSearchQuery);
  const updateMemberRole = useTeamStore((s) => s.updateMemberRole);
  const deactivateMember = useTeamStore((s) => s.deactivateMember);
  const profile = useAuthStore((s) => s.profile);
  const isAdmin = profile?.role === 'admin';

  const filteredMembers = useFilteredMembers();

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleMemberPress = useCallback(
    (member: Profile) => {
      if (!isAdmin || member.id === profile?.id) return;

      const roleOptions: Role[] = ['admin', 'lead', 'member'];
      const otherRoles = roleOptions.filter((r) => r !== member.role);

      Alert.alert(
        member.full_name,
        `Current role: ${member.role}`,
        [
          ...otherRoles.map((role) => ({
            text: `Change to ${role}`,
            onPress: async () => {
              try {
                await updateMemberRole(member.id, role);
              } catch {
                Alert.alert('Error', 'Failed to update role');
              }
            },
          })),
          {
            text: 'Deactivate',
            style: 'destructive' as const,
            onPress: () => {
              Alert.alert(
                'Deactivate Member',
                `Are you sure you want to deactivate ${member.full_name}? They will no longer appear in the team directory.`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Deactivate',
                    style: 'destructive',
                    onPress: () => deactivateMember(member.id),
                  },
                ]
              );
            },
          },
          { text: 'Cancel', style: 'cancel' as const },
        ]
      );
    },
    [isAdmin, profile?.id, updateMemberRole, deactivateMember]
  );

  const renderMember = useCallback(
    ({ item }: { item: Profile }) => (
      <MemberCard
        member={item}
        onPress={() => handleMemberPress(item)}
        showActions={isAdmin && item.id !== profile?.id}
      />
    ),
    [isAdmin, profile?.id, handleMemberPress]
  );

  // Show skeleton on first load (no members yet + loading)
  const isFirstLoad = members.length === 0 && isLoading;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">Team</Text>
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            {members.length} member{members.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <View className="flex-row items-center bg-white dark:bg-gray-800 rounded-xl px-4 min-h-[48px] border border-gray-200 dark:border-gray-700">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            className="flex-1 ml-2 text-base text-gray-900 dark:text-white"
            placeholder="Search by name or role..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Search team members"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={12}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isFirstLoad ? (
        <View className="px-4 pt-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : filteredMembers.length === 0 && !isLoading ? (
        <EmptyState
          icon="people-outline"
          title={searchQuery ? 'No matches' : 'No team members yet'}
          description={
            searchQuery
              ? `No members match "${searchQuery}". Try a different search.`
              : 'Team members will appear here as they join. Share the app to grow your team.'
          }
        />
      ) : (
        <FlatList
          data={filteredMembers}
          renderItem={renderMember}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8 }}
          refreshing={isLoading}
          onRefresh={fetchMembers}
        />
      )}
    </SafeAreaView>
  );
}
