import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TextInput, Alert, Pressable, Modal, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTeamStore, useFilteredMembers } from '../../src/stores/teamStore';
import { useAuthStore } from '../../src/stores/authStore';
import { MemberCard } from '../../src/components/MemberCard';
import { EmptyState } from '../../src/components/EmptyState';
import { SkeletonCard } from '../../src/components/SkeletonCard';
import { TaskCapabilityPicker } from '../../src/components/TaskCapabilityPicker';
import { inviteMember, getTeamInvites } from '../../src/services/profiles';
import type { Profile, Role, TeamInvite } from '../../src/types/database';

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

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [selectedMemberForTasks, setSelectedMemberForTasks] = useState<string | null>(null);
  const [pendingInvites, setPendingInvites] = useState<TeamInvite[]>([]);

  const filteredMembers = useFilteredMembers();

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const loadInvites = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const all = await getTeamInvites();
      setPendingInvites(all.filter((i) => i.status === 'pending'));
    } catch {
      // Non-fatal — surfacing invites is a nicety, not a core flow.
      setPendingInvites([]);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  const handleInvite = useCallback(async () => {
    const email = inviteEmail.trim();
    if (!email) {
      Alert.alert('Email required', 'Please enter an email address.');
      return;
    }
    setInviting(true);
    try {
      await inviteMember(email);
      setShowInvite(false);
      setInviteEmail('');
      Alert.alert('Invitation sent', `Invitation sent to ${email}`);
      void loadInvites();
    } catch {
      Alert.alert('Error', 'Failed to send invitation. Please try again.');
    } finally {
      setInviting(false);
    }
  }, [inviteEmail, loadInvites]);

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
            text: 'Manage Tasks',
            onPress: () => setSelectedMemberForTasks(member.id),
          },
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
          <View className="flex-row items-center gap-3">
            <Text className="text-sm text-gray-500 dark:text-gray-400">
              {members.length} member{members.length !== 1 ? 's' : ''}
            </Text>
            {isAdmin ? (
              <Pressable
                onPress={() => setShowInvite(true)}
                className="w-11 h-11 items-center justify-center rounded-full bg-blue-600"
                accessibilityLabel="Invite member"
                accessibilityRole="button"
                hitSlop={8}
              >
                <Ionicons name="person-add" size={20} color="white" />
              </Pressable>
            ) : null}
          </View>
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

      <Modal
        visible={showInvite}
        animationType="slide"
        transparent
        onRequestClose={() => setShowInvite(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end"
        >
          <View className="bg-white dark:bg-gray-800 rounded-t-3xl px-6 pt-6 pb-10 shadow-lg">
            <View className="flex-row items-center justify-between mb-6">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">Invite Member</Text>
              <Pressable
                onPress={() => { setShowInvite(false); setInviteEmail(''); }}
                className="w-11 h-11 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700"
                accessibilityLabel="Close invite modal"
                accessibilityRole="button"
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </Pressable>
            </View>

            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-2">
              Enter the email address of the person you want to invite.
            </Text>

            <View className="flex-row items-center bg-gray-100 dark:bg-gray-700 rounded-xl px-4 min-h-[48px] mb-4 border border-gray-200 dark:border-gray-600">
              <Ionicons name="mail-outline" size={20} color="#9CA3AF" />
              <TextInput
                className="flex-1 ml-2 text-base text-gray-900 dark:text-white"
                placeholder="name@example.com"
                placeholderTextColor="#9CA3AF"
                value={inviteEmail}
                onChangeText={setInviteEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                accessibilityLabel="Invite email address"
              />
            </View>

            <Pressable
              onPress={handleInvite}
              disabled={inviting}
              className="h-12 bg-blue-600 rounded-xl items-center justify-center"
              accessibilityLabel="Send invite"
              accessibilityRole="button"
            >
              {inviting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-base">Send Invite</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Manage Tasks Modal (admin only) */}
      <Modal
        visible={selectedMemberForTasks !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedMemberForTasks(null)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="bg-white dark:bg-gray-900 rounded-t-3xl" style={{ height: '85%' }}>
            <View className="flex-row items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100 dark:border-gray-700">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Manage Tasks
              </Text>
              <Pressable
                onPress={() => setSelectedMemberForTasks(null)}
                className="w-11 h-11 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700"
                accessibilityLabel="Close manage tasks modal"
                accessibilityRole="button"
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </Pressable>
            </View>
            <View className="flex-1">
              {selectedMemberForTasks ? (
                <TaskCapabilityPicker
                  userId={selectedMemberForTasks}
                  editable
                  onClose={() => setSelectedMemberForTasks(null)}
                />
              ) : null}
            </View>
          </View>
        </View>
      </Modal>

      {isAdmin && pendingInvites.length > 0 ? (
        <View className="px-4 mb-3">
          <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
            Pending Invites
          </Text>
          {pendingInvites.map((invite) => (
            <View
              key={invite.id}
              className="flex-row items-center py-2 px-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg mb-1"
            >
              <Ionicons name="mail-outline" size={16} color="#F59E0B" />
              <Text className="text-sm text-gray-700 dark:text-gray-300 ml-2 flex-1" numberOfLines={1}>
                {invite.email}
              </Text>
              <View className="px-2 py-0.5 bg-amber-100 dark:bg-amber-800 rounded-full">
                <Text className="text-xs font-medium text-amber-700 dark:text-amber-200">
                  Pending
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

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
