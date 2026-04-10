import { useEffect, useState, useRef } from 'react';
import { View, Text, ScrollView, Pressable, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEventStore } from '../../src/stores/eventStore';
import { useAuthStore } from '../../src/stores/authStore';
import { subscribeToClockIns, subscribeToTasks } from '../../src/services/events';
import { supabase } from '../../src/services/supabase';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/Input';
import { SelfieCamera } from '../../src/components/SelfieCamera';
import { usePhotoCapture } from '../../src/hooks/usePhotoCapture';
import { uploadClockInSelfie } from '../../src/services/storage';
import { getRsvpsForEvent, submitRsvp, approveLateness, updateRsvpStatus, subscribeToRsvps } from '../../src/services/rsvp';
import { notifyLateApproval, notifyLateDenial } from '../../src/services/notifications';
import { startTask, completeTaskWithTracking } from '../../src/services/liveTaskTracking';
import { suggestNextTask } from '../../src/services/nextTaskSuggestion';
import { notifyTaskStarted, notifyTaskCompleted, notifyLateJoiner, notifySkillGap, notifyClockIn } from '../../src/services/teamNotifications';
import { detectSkillGaps, SkillGap } from '../../src/services/skillGapDetection';
import { getMemberSkills, getAllSkills } from '../../src/services/skills';
import { getAssignmentsForEvent } from '../../src/services/taskAssignments';
import type { Task, ClockIn, EventRsvp, RsvpStatus, Skill, TaskAssignment } from '../../src/types/database';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAuthStore((s) => s.profile);
  const {
    selectedEvent, isLoading, fetchEventById,
    clockIns, fetchClockIns, clockIn, addRealtimeClockIn,
    tasks, fetchTasks, createTask, completeTask, updateRealtimeTask,
    updateEventStatus,
  } = useEventStore();
  const router = useRouter();
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';

  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { photo, isCapturing, takeSelfie, pickFromGallery, clearPhoto } = usePhotoCapture();

  // RSVP state
  const [rsvps, setRsvps] = useState<EventRsvp[]>([]);
  const [myRsvp, setMyRsvp] = useState<EventRsvp | null>(null);
  const [showRsvpForm, setShowRsvpForm] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>('attending');
  const [proposedTime, setProposedTime] = useState('');
  const [rsvpLoading, setRsvpLoading] = useState(false);

  // Live tracking state
  const [suggestedTask, setSuggestedTask] = useState<Task | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [skillGaps, setSkillGaps] = useState<SkillGap[]>([]);
  const [memberSkills, setMemberSkills] = useState<Skill[]>([]);
  const [allSkillsData, setAllSkillsData] = useState<Skill[]>([]);
  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const notifiedGapTaskIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!id) return;
    fetchEventById(id);
    fetchClockIns(id);
    fetchTasks(id);

    getRsvpsForEvent(id).then((data) => {
      setRsvps(data);
      const mine = data.find((r) => r.user_id === profile?.id);
      if (mine) setMyRsvp(mine);
    }).catch(() => {});

    // Load skills and assignments for live tracking
    if (profile?.id) {
      getMemberSkills(profile.id).then(setMemberSkills).catch(() => {});
    }
    getAllSkills().then(setAllSkillsData).catch(() => {});
    getAssignmentsForEvent(id).then(setAssignments).catch(() => {});

    const clockInChannel = subscribeToClockIns(id, addRealtimeClockIn);
    const taskChannel = subscribeToTasks(id, updateRealtimeTask);
    const rsvpChannel = subscribeToRsvps(id, (rsvp) => {
      setRsvps((prev) => {
        const idx = prev.findIndex((r) => r.id === rsvp.id);
        return idx >= 0 ? prev.map((r) => r.id === rsvp.id ? rsvp : r) : [...prev, rsvp];
      });
      if (rsvp.user_id === profile?.id) setMyRsvp(rsvp);
    });

    return () => {
      supabase.removeChannel(clockInChannel);
      supabase.removeChannel(taskChannel);
      supabase.removeChannel(rsvpChannel);
    };
  }, [id]);

  // Skill gap detection
  useEffect(() => {
    if (selectedEvent?.status !== 'active') return;
    if (tasks.length === 0 || allSkillsData.length === 0) return;

    const clockedInIds = clockIns.map((c) => c.user_id);
    const gaps = detectSkillGaps(tasks, clockedInIds, allSkillsData);
    setSkillGaps(gaps);

    // Notify once per gap task
    for (const gap of gaps) {
      if (!notifiedGapTaskIds.current.has(gap.task.id)) {
        notifiedGapTaskIds.current.add(gap.task.id);
        notifySkillGap(gap.task.title, selectedEvent.title).catch(() => {});
      }
    }
  }, [tasks, clockIns, allSkillsData, selectedEvent?.status, selectedEvent?.title]);

  const isClocked = clockIns.some((c) => c.user_id === profile?.id);

  const handleClockIn = () => {
    if (!profile || !id) return;
    setShowCamera(true);
  };

  const handleSelfieAccept = async (uri: string, base64: string) => {
    if (!profile || !id || !selectedEvent) return;
    setIsUploading(true);
    try {
      const selfieUrl = await uploadClockInSelfie(id, profile.id, base64);
      await clockIn(id, profile.id, selfieUrl, profile.full_name);
      setShowCamera(false);
      clearPhoto();

      // Late joiner detection + clock-in notification
      const eventStart = new Date(selectedEvent.starts_at);
      const now = new Date();
      const isLate = now > eventStart;
      notifyClockIn(profile.full_name, selectedEvent.title, isLate, selfieUrl).catch(() => {});

      if (isLate) {
        const myInProgressTasks = tasks.filter(
          (t) => t.status === 'in_progress' && t.assigned_to === profile.id
        );
        for (const t of myInProgressTasks) {
          notifyLateJoiner(profile.full_name, t.title).catch(() => {});
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to clock in. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCameraCancel = () => {
    setShowCamera(false);
    clearPhoto();
  };

  const handleStartTask = async (task: Task) => {
    if (!profile || !id) return;
    try {
      await startTask(task.id, profile.id);
      notifyTaskStarted(profile.full_name, task.title, selectedEvent?.title ?? '').catch(() => {});
      fetchTasks(id);
    } catch {
      Alert.alert('Error', 'Failed to start task');
    }
  };

  const handleCompleteTask = (task: Task) => {
    if (!profile || !id) return;
    const onBehalf = task.assigned_to !== profile.id;
    if (onBehalf && !isAdminOrLead) return;

    Alert.alert(
      'Complete Task',
      onBehalf
        ? `Complete "${task.title}" on behalf of the assigned member?`
        : `Mark "${task.title}" as completed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              const result = await completeTaskWithTracking(task.id, profile.id);
              notifyTaskCompleted(profile.full_name, task.title, result.actualMinutes, selectedEvent?.title ?? '').catch(() => {});
              fetchTasks(id);

              // Next-task suggestion
              const updatedTasks = tasks.map((t) =>
                t.id === task.id ? { ...t, status: 'completed' as const } : t
              );
              const nextTask = suggestNextTask(updatedTasks, memberSkills, profile.id);
              if (nextTask) {
                setSuggestedTask(nextTask);
                setShowSuggestion(true);
              } else {
                setSuggestedTask(null);
                setShowSuggestion(true);
              }
            } catch {
              Alert.alert('Error', 'Failed to complete task');
            }
          },
        },
      ]
    );
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim() || !id) return;
    try {
      await createTask({ event_id: id, title: newTaskTitle.trim(), sort_order: tasks.length });
      setNewTaskTitle('');
      setShowAddTask(false);
    } catch {
      Alert.alert('Error', 'Failed to add task');
    }
  };

  const handleRsvpSubmit = async () => {
    if (!profile || !id || !selectedEvent) return;
    setRsvpLoading(true);
    try {
      const rsvp = await submitRsvp({
        event_id: id,
        user_id: profile.id,
        status: rsvpStatus,
        proposed_time:
          rsvpStatus === 'late' && proposedTime
            ? new Date(`${new Date(selectedEvent.starts_at).toISOString().split('T')[0]}T${proposedTime}`).toISOString()
            : null,
      });
      setMyRsvp(rsvp);
      setRsvps((prev) => {
        const idx = prev.findIndex((r) => r.id === rsvp.id);
        return idx >= 0 ? prev.map((r) => r.id === rsvp.id ? rsvp : r) : [...prev, rsvp];
      });
      setShowRsvpForm(false);
    } catch {
      Alert.alert('Error', 'Failed to submit RSVP');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleApproveLateness = async (rsvpId: string) => {
    try {
      const updated = await approveLateness(rsvpId);
      setRsvps((prev) => prev.map((r) => r.id === rsvpId ? updated : r));
      if (selectedEvent) {
        notifyLateApproval(selectedEvent.id, selectedEvent.title).catch(() => {});
      }
    } catch {
      Alert.alert('Error', 'Failed to approve');
    }
  };

  const handleDenyLateness = async (rsvpId: string) => {
    try {
      const updated = await updateRsvpStatus(rsvpId, 'absent');
      setRsvps((prev) => prev.map((r) => r.id === rsvpId ? updated : r));
      if (selectedEvent) {
        notifyLateDenial(selectedEvent.id, selectedEvent.title).catch(() => {});
      }
    } catch {
      Alert.alert('Error', 'Failed to deny');
    }
  };

  if (isLoading || !selectedEvent) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
      </SafeAreaView>
    );
  }

  const date = new Date(selectedEvent.starts_at);
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const pendingLateRsvps = rsvps.filter((r) => r.status === 'late' && !r.admin_approved);

  const canClockIn =
    !isClocked &&
    selectedEvent.status !== 'completed' &&
    selectedEvent.status !== 'cancelled';

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <Stack.Screen options={{ title: selectedEvent?.title ?? 'Event' }} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        {/* Prominent Clock-In CTA */}
        {canClockIn ? (
          <View className="bg-primary-600 dark:bg-primary-700 rounded-2xl p-5 mb-4 shadow-lg">
            <View className="flex-row items-center">
              <View className="w-14 h-14 rounded-full bg-white/20 items-center justify-center mr-4">
                <Ionicons name="camera" size={28} color="#FFFFFF" />
              </View>
              <View className="flex-1">
                <Text className="text-white text-lg font-bold">Clock In with Selfie</Text>
                <Text className="text-white/80 text-sm mt-0.5">Tap to take your attendance photo</Text>
              </View>
            </View>
            <Pressable
              onPress={handleClockIn}
              disabled={isUploading}
              className="mt-4 bg-white rounded-xl py-3.5 items-center active:opacity-80"
              accessibilityRole="button"
              accessibilityLabel="Clock in with selfie"
            >
              <Text className="text-primary-600 font-bold text-base">
                {isUploading ? 'Uploading…' : 'Take Selfie to Clock In'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Event Header */}
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">{selectedEvent.title}</Text>
        <Text className="text-base text-gray-500 dark:text-gray-400 mt-1">
          {date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          {' at '}
          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
        {selectedEvent.clock_in_time ? (
          <Text className="text-sm text-primary-600 dark:text-primary-400 mt-1">
            Team arrival: {new Date(selectedEvent.clock_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        ) : null}

        {/* Status + Actions */}
        <View className="flex-row items-center gap-3 mt-4 mb-6">
          {selectedEvent.status === 'upcoming' && isAdminOrLead ? (
            <Button title="Start Event" onPress={() => updateEventStatus(selectedEvent.id, 'active')} />
          ) : null}
          {selectedEvent.status === 'active' && isAdminOrLead ? (
            <Button title="Complete Event" variant="secondary" onPress={() => updateEventStatus(selectedEvent.id, 'completed')} />
          ) : null}
        </View>

        {/* Next-Task Suggestion Banner */}
        {showSuggestion ? (
          <View className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 mb-4 border border-indigo-200 dark:border-indigo-700">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                {suggestedTask ? (
                  <>
                    <Text className="text-sm text-indigo-600 dark:text-indigo-300 font-medium">Next suggested task:</Text>
                    <Text className="text-base font-semibold text-indigo-900 dark:text-indigo-100 mt-1">{suggestedTask.title}</Text>
                  </>
                ) : (
                  <Text className="text-base font-semibold text-indigo-900 dark:text-indigo-100">All your tasks are done!</Text>
                )}
              </View>
              <Pressable onPress={() => setShowSuggestion(false)} className="min-w-[44px] min-h-[44px] items-center justify-center">
                <Ionicons name="close" size={20} color="#6366F1" />
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Clock-In Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Attendance ({clockIns.length})
            </Text>
            {isClocked ? (
              <View className="flex-row items-center">
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text className="text-sm text-green-600 dark:text-green-400 ml-1">Clocked In</Text>
              </View>
            ) : null}
          </View>

          {clockIns.length === 0 ? (
            <Text className="text-gray-500 dark:text-gray-400">No one has clocked in yet.</Text>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {clockIns.map((c) => (
                <View key={c.id} className="items-center">
                  <View className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 items-center justify-center">
                    <Text className="text-sm font-bold text-green-700 dark:text-green-300">
                      {(c.user?.full_name ?? '?').charAt(0)}
                    </Text>
                  </View>
                  <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {(c.user?.full_name ?? 'Unknown').split(' ')[0]}
                  </Text>
                  {c.late_status && c.late_status !== 'on_time' ? (
                    <View className={`px-1.5 py-0.5 rounded-full mt-0.5 ${c.late_status === 'approved_late' ? 'bg-amber-100 dark:bg-amber-900' : 'bg-red-100 dark:bg-red-900'}`}>
                      <Text className={`text-[10px] ${c.late_status === 'approved_late' ? 'text-amber-700 dark:text-amber-300' : 'text-red-700 dark:text-red-300'}`}>
                        {c.late_status === 'approved_late' ? 'Late ✓' : 'Late'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Admin: Pending Late Requests */}
        {isAdminOrLead && pendingLateRsvps.length > 0 ? (
          <View className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 mb-4">
            <Text className="text-lg font-semibold text-amber-800 dark:text-amber-200 mb-3">
              Pending Late Requests ({pendingLateRsvps.length})
            </Text>
            {pendingLateRsvps.map((rsvp) => (
              <View key={rsvp.id} className="flex-row items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg mb-2">
                <View className="flex-1 mr-2">
                  <Text className="text-base text-gray-900 dark:text-white">{rsvp.user?.full_name ?? 'Unknown'}</Text>
                  {rsvp.proposed_time ? (
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                      Arriving: {new Date(rsvp.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  ) : null}
                </View>
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => handleApproveLateness(rsvp.id)}
                    className="bg-green-500 px-4 py-2 rounded-lg min-w-[44px] min-h-[44px] items-center justify-center"
                  >
                    <Text className="text-white font-medium">Approve</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleDenyLateness(rsvp.id)}
                    className="bg-red-500 px-4 py-2 rounded-lg min-w-[44px] min-h-[44px] items-center justify-center"
                  >
                    <Text className="text-white font-medium">Deny</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* RSVP Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">RSVP</Text>

          {/* Current user's RSVP status */}
          {myRsvp && !showRsvpForm ? (
            <View className="flex-row items-center mb-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <Ionicons
                name={myRsvp.status === 'attending' ? 'checkmark-circle' : myRsvp.status === 'late' ? 'time' : 'close-circle'}
                size={20}
                color={myRsvp.status === 'attending' ? '#10B981' : myRsvp.status === 'late' ? '#F59E0B' : '#EF4444'}
              />
              <Text className="ml-2 text-base text-gray-900 dark:text-white capitalize">{myRsvp.status}</Text>
              {myRsvp.status === 'late' && myRsvp.proposed_time ? (
                <Text className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                  ({new Date(myRsvp.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </Text>
              ) : null}
              {myRsvp.status === 'late' ? (
                <View
                  className="ml-2 px-2 py-1 rounded-full"
                  style={{ backgroundColor: myRsvp.admin_approved ? '#D1FAE5' : '#FEF3C7' }}
                >
                  <Text className="text-xs" style={{ color: myRsvp.admin_approved ? '#065F46' : '#92400E' }}>
                    {myRsvp.admin_approved ? 'Approved' : 'Pending'}
                  </Text>
                </View>
              ) : null}
              <Pressable
                className="ml-auto min-w-[44px] min-h-[44px] items-center justify-center"
                onPress={() => {
                  setRsvpStatus(myRsvp.status);
                  setProposedTime('');
                  setShowRsvpForm(true);
                }}
              >
                <Text className="text-indigo-600 dark:text-indigo-400 text-sm font-medium">Change</Text>
              </Pressable>
            </View>
          ) : !showRsvpForm ? (
            <Button title="Respond to Event" onPress={() => setShowRsvpForm(true)} />
          ) : null}

          {/* RSVP Form */}
          {showRsvpForm ? (
            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Your response:</Text>
              <View className="flex-row gap-2 mb-3">
                <Pressable
                  onPress={() => setRsvpStatus('attending')}
                  className={`flex-1 min-h-[44px] rounded-lg items-center justify-center ${rsvpStatus === 'attending' ? 'bg-green-500' : 'bg-gray-100 dark:bg-gray-700'}`}
                >
                  <Text className={`font-medium text-sm ${rsvpStatus === 'attending' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    Attending
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setRsvpStatus('late')}
                  className={`flex-1 min-h-[44px] rounded-lg items-center justify-center ${rsvpStatus === 'late' ? 'bg-amber-500' : 'bg-gray-100 dark:bg-gray-700'}`}
                >
                  <Text className={`font-medium text-sm ${rsvpStatus === 'late' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    Late
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setRsvpStatus('absent')}
                  className={`flex-1 min-h-[44px] rounded-lg items-center justify-center ${rsvpStatus === 'absent' ? 'bg-red-500' : 'bg-gray-100 dark:bg-gray-700'}`}
                >
                  <Text className={`font-medium text-sm ${rsvpStatus === 'absent' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    Absent
                  </Text>
                </Pressable>
              </View>
              {rsvpStatus === 'late' ? (
                <View className="mb-3">
                  <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estimated arrival time (HH:MM):</Text>
                  <TextInput
                    className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-3 text-base text-gray-900 dark:text-white"
                    value={proposedTime}
                    onChangeText={setProposedTime}
                    placeholder="e.g. 09:30"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              ) : null}
              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => setShowRsvpForm(false)}
                  className="flex-1 min-h-[44px] rounded-lg items-center justify-center bg-gray-100 dark:bg-gray-700"
                >
                  <Text className="text-gray-700 dark:text-gray-300 font-medium">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleRsvpSubmit}
                  disabled={rsvpLoading}
                  className="flex-1 min-h-[44px] rounded-lg items-center justify-center bg-indigo-600"
                >
                  <Text className="text-white font-medium">{rsvpLoading ? 'Submitting...' : 'Submit'}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* All RSVPs grouped by status */}
          <RsvpList rsvps={rsvps} />
        </View>

        {/* Manage Assignments Button */}
        {isAdminOrLead && tasks.length > 0 ? (
          <Pressable
            onPress={() => router.push({ pathname: '/event/assignments' as never, params: { eventId: id } })}
            className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 mb-4 flex-row items-center justify-between min-h-[52px]"
          >
            <View className="flex-row items-center">
              <Ionicons name="bulb" size={22} color="#4F46E5" />
              <View className="ml-3">
                <Text className="text-base font-semibold text-indigo-700 dark:text-indigo-300">Manage Assignments</Text>
                <Text className="text-xs text-indigo-500 dark:text-indigo-400">Smart suggestions, ordering, multi-assign</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#4F46E5" />
          </Pressable>
        ) : null}

        {/* Skill Gap Warning */}
        {skillGaps.length > 0 ? (
          <View className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 mb-4 border border-amber-200 dark:border-amber-700">
            <View className="flex-row items-center mb-2">
              <Ionicons name="warning" size={20} color="#F59E0B" />
              <Text className="text-base font-semibold text-amber-800 dark:text-amber-200 ml-2">Skill Gap Warning</Text>
            </View>
            {skillGaps.map((gap) => (
              <Text key={gap.task.id} className="text-sm text-amber-700 dark:text-amber-300 ml-7">
                No one available can do &quot;{gap.task.title}&quot; ({gap.requiredSkill}). Consider cross-training.
              </Text>
            ))}
          </View>
        ) : null}

        {/* Tasks Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Tasks ({completedTasks}/{tasks.length})
            </Text>
            {isAdminOrLead ? (
              <Pressable onPress={() => setShowAddTask(!showAddTask)} className="min-w-[44px] min-h-[44px] items-center justify-center">
                <Ionicons name={showAddTask ? 'close' : 'add-circle'} size={24} color="#4F46E5" />
              </Pressable>
            ) : null}
          </View>

          {showAddTask ? (
            <View className="mb-3">
              <Input label="Task Title" value={newTaskTitle} onChangeText={setNewTaskTitle} placeholder="e.g., Set up projector" />
              <Button title="Add Task" onPress={handleAddTask} disabled={!newTaskTitle.trim()} />
            </View>
          ) : null}

          {tasks.length === 0 ? (
            <Text className="text-gray-500 dark:text-gray-400">
              No tasks yet. {isAdminOrLead ? 'Add tasks to track setup progress.' : ''}
            </Text>
          ) : (
            tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                canStart={
                  task.status === 'pending' &&
                  (task.assigned_to === profile?.id || isAdminOrLead)
                }
                canComplete={
                  task.status === 'in_progress' &&
                  (task.assigned_to === profile?.id || isAdminOrLead)
                }
                onStart={() => handleStartTask(task)}
                onComplete={() => handleCompleteTask(task)}
                isOnBehalf={task.assigned_to !== profile?.id}
                isActive={selectedEvent?.status === 'active'}
              />
            ))
          )}
        </View>
        <View className="h-8" />
      </ScrollView>
      </KeyboardAvoidingView>

      {showCamera ? (
        <SelfieCamera
          onAccept={handleSelfieAccept}
          onCancel={handleCameraCancel}
          photoUri={photo?.uri ?? null}
          isCapturing={isCapturing || isUploading}
          onCapture={takeSelfie}
          onPickGallery={pickFromGallery}
          onRetake={clearPhoto}
          base64={photo?.base64 ?? null}
        />
      ) : null}
    </SafeAreaView>
  );
}

function RsvpList({ rsvps }: { rsvps: EventRsvp[] }) {
  const attending = rsvps.filter((r) => r.status === 'attending');
  const late = rsvps.filter((r) => r.status === 'late');
  const absent = rsvps.filter((r) => r.status === 'absent');

  if (rsvps.length === 0) {
    return (
      <Text className="text-gray-500 dark:text-gray-400 text-sm mt-2">No responses yet. Be the first to RSVP!</Text>
    );
  }

  return (
    <View className="mt-3 gap-3">
      <RsvpGroup
        label="Attending"
        color="#10B981"
        iconName="checkmark-circle"
        rsvps={attending}
      />
      <RsvpGroup
        label="Late"
        color="#F59E0B"
        iconName="time"
        rsvps={late}
        showTime
      />
      <RsvpGroup
        label="Absent"
        color="#EF4444"
        iconName="close-circle"
        rsvps={absent}
      />
    </View>
  );
}

function RsvpGroup({
  label,
  color,
  iconName,
  rsvps,
  showTime,
}: {
  label: string;
  color: string;
  iconName: 'checkmark-circle' | 'time' | 'close-circle';
  rsvps: EventRsvp[];
  showTime?: boolean;
}) {
  return (
    <View>
      <View className="flex-row items-center gap-1 mb-1">
        <Ionicons name={iconName} size={16} color={color} />
        <Text className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} ({rsvps.length})
        </Text>
      </View>
      {rsvps.length === 0 ? (
        <Text className="text-xs text-gray-400 dark:text-gray-500 ml-5">No responses</Text>
      ) : (
        <View className="flex-row flex-wrap gap-2 ml-5">
          {rsvps.map((rsvp) => (
            <View key={rsvp.id} className="flex-row items-center gap-1">
              <View className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 items-center justify-center">
                <Text className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  {(rsvp.user?.full_name ?? '?').charAt(0)}
                </Text>
              </View>
              <View>
                <Text className="text-sm text-gray-800 dark:text-gray-200">
                  {rsvp.user?.full_name ?? 'Unknown'}
                </Text>
                {showTime && rsvp.proposed_time ? (
                  <Text className="text-xs text-amber-600 dark:text-amber-400">
                    {new Date(rsvp.proposed_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {rsvp.admin_approved ? ' · Approved' : ' · Pending'}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function TaskRow({ task, canStart, canComplete, onStart, onComplete, isOnBehalf, isActive }: {
  task: Task;
  canStart: boolean;
  canComplete: boolean;
  onStart: () => void;
  onComplete: () => void;
  isOnBehalf: boolean;
  isActive: boolean;
}) {
  const isCompleted = task.status === 'completed';
  const isInProgress = task.status === 'in_progress';
  return (
    <View
      className={`p-3 rounded-lg mb-2 ${
        isCompleted
          ? 'bg-green-50 dark:bg-green-900/20'
          : isInProgress
          ? 'bg-blue-50 dark:bg-blue-900/20'
          : 'bg-gray-50 dark:bg-gray-700/50'
      }`}
      accessibilityLabel={`${task.title}, ${task.status}`}
    >
      <View className="flex-row items-center">
        <View className="mr-3">
          {isCompleted ? (
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
          ) : isInProgress ? (
            <Ionicons name="play-circle" size={24} color="#3B82F6" />
          ) : (
            <Ionicons name="ellipse-outline" size={24} color="#9CA3AF" />
          )}
        </View>
        <View className="flex-1">
          <Text className={`text-base ${isCompleted ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}>
            {task.title}
          </Text>
          {task.assigned_user ? (
            <Text className="text-xs text-gray-400 dark:text-gray-500">
              Assigned to {task.assigned_user.full_name}
            </Text>
          ) : null}
          {isInProgress && task.started_at ? (
            <Text className="text-xs text-blue-500 dark:text-blue-400">
              Started at {new Date(task.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          ) : null}
          {isCompleted && task.actual_minutes != null ? (
            <Text className="text-xs text-green-600 dark:text-green-400">
              Completed in {task.actual_minutes} min
            </Text>
          ) : null}
          {isCompleted && task.completed_on_behalf ? (
            <Text className="text-xs text-amber-500">Completed on behalf</Text>
          ) : null}
        </View>
      </View>
      {/* Action buttons */}
      {isActive && canStart ? (
        <Pressable
          onPress={onStart}
          className="mt-2 ml-9 bg-indigo-600 rounded-lg min-w-[44px] min-h-[44px] items-center justify-center px-4"
        >
          <Text className="text-white font-medium text-sm">Start Task</Text>
        </Pressable>
      ) : null}
      {isActive && canComplete ? (
        <Pressable
          onPress={onComplete}
          className="mt-2 ml-9 bg-green-600 rounded-lg min-w-[44px] min-h-[44px] items-center justify-center px-4"
        >
          <Text className="text-white font-medium text-sm">Complete Task</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
