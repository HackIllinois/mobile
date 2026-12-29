import React, { useCallback, useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  TouchableOpacity,
  FlatList,
  Image,
  ImageBackground,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- Components ---
import { EventHeader, EventDay } from '../../components/eventScreen/EventHeader';
import EventTabs, { ScheduleView } from '../../components/eventScreen/EventTabs'; 
import { EventCard } from '../../components/eventScreen/EventCard';
import CalendarView from '../../components/eventScreen/CalendarView';


import EventDetailModal from '../../components/eventScreen/EventDetailModal';
import MentorDetailModal from '../../components/eventScreen/MentorDetailModal';
import MenuModal from '../../components/eventScreen/MenuModal';
import Background from '../../components/eventScreen/Background';

// --- Hooks & Utils ---
import { useEvents } from '../../lib/fetchEvents';
import { useSavedEvents } from '../../lib/fetchSavedEvents';
import { useMentorOfficeHours } from '../../lib/fetchMentorOfficeHours';
import { useMentorProfiles } from '../../lib/fetchMentorProfiles';
import { Event } from '../../types';
import { getPhoneFrame } from '../../lib/layout';
import { useStaffShifts } from '../../lib/fetchStaffShifts';
import * as SecureStore from 'expo-secure-store';

import { useLocalSearchParams, useRouter } from "expo-router";
import ProfileSvg from '../../assets/profile.svg';
import SavedIcon from '../../assets/schedule/bookmark-filled.svg';
import UnsavedIcon from '../../assets/schedule/bookmark.svg';

// --- Types ---
type ScheduleMode = 'events' | 'mentorship' | 'shifts';

type MentorshipSession = {
  id: string;
  mentorName: string;
  location: string;
  startTime: number; 
  endTime: number;   
  track?: string;
  bio?: string;
  topics?: string[];
  contact?: string;
};

// --- Constants ---
const { height } = getPhoneFrame();



export default function EventScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ focusEvent?: string; focusEventId?: string; focusRequestId?: string }>();
  const insets = useSafeAreaInsets();
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('events');
  const [view, setView] = useState<ScheduleView>('list');
  const flatListRef = useRef<any>(null);

  // --- Data Hooks ---
  const { events = [], loading: eventsLoading, error: eventsError, refetch: refetchEvents } = useEvents();
  const { savedEventIds: savedEventIdsList } = useSavedEvents();
  
  const isMentors = scheduleMode === 'mentorship';
  const {
    mentorOfficeHours,
    guest: mentorsGuest,
    loading: mentorsLoading,
    error: mentorsError,
    refetch: refetchMentors,
  } = useMentorOfficeHours(isMentors);
  const { mentorProfiles } = useMentorProfiles(isMentors);

  const [isStaff, setIsStaff] = useState(false);
  useEffect(() => {
    SecureStore.getItemAsync('userRoles').then((rolesString) => {
      if (rolesString) {
        const roles: string[] = JSON.parse(rolesString);
        setIsStaff(roles.includes('STAFF') || roles.includes('ADMIN'));
      }
    }).catch(() => {});
  }, []);

  const isShifts = scheduleMode === 'shifts';
  const {
    shifts,
    loading: shiftsLoading,
    error: shiftsError,
    refetch: refetchShifts,
  } = useStaffShifts(isStaff && isShifts);

  // --- State ---
  const [savedEventIds, setSavedEventIds] = useState<Set<string>>(new Set());
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSave, setSaveValue] = useState<boolean>(false);
  const [menuModalVisible, setMenuModalVisible] = useState(false);
  const [selectedEventForMenu, setSelectedEventForMenu] = useState<Event | null>(null);
  
  const [selectedMentorSession, setSelectedMentorSession] = useState<MentorshipSession | null>(null);
  const [mentorModalVisible, setMentorModalVisible] = useState(false);


  useEffect(() => {
    setSavedEventIds(new Set(savedEventIdsList));
  }, [savedEventIdsList]);

  // Reset scroll position when filters change
  useEffect(() => {
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ offset: 0, animated: false });
    }
  }, [selectedDay, selectedSave, scheduleMode]);

  // --- Handlers ---
  const handleEventPress = (event: Event) => {
    setSelectedEvent(event);
    setModalVisible(true);
  };

  const handleShowMenu = (event: Event) => {
    setSelectedEventForMenu(event);
    setMenuModalVisible(true);
  };

  const handleMentorPress = (session: MentorshipSession) => {
    setSelectedMentorSession(session);
    setMentorModalVisible(true);
  };

  // Unified Refresh Logic
  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);

    if (scheduleMode === 'events') {
      await refetchEvents();
    } else if (scheduleMode === 'mentorship') {
      await refetchMentors();
    } else {
      await refetchShifts();
    }

    setIsRefreshing(false);
  }, [refetchEvents, refetchMentors, refetchShifts, scheduleMode]);

  const handleSave = async (eventId: string) => {
    setSavedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(eventId)) next.delete(eventId);
      else next.add(eventId);

      AsyncStorage.setItem('savedEvents', JSON.stringify(Array.from(next))).catch((e) =>
        console.error('Failed to save events', e),
      );
      return next;
    });
  };

  const isToday = (d: Date) => {
    const today = new Date(); 
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  };

  const eventDays: EventDay[] = useMemo(() => {
    if (!events.length) return [];
    const dateMap = new Map<string, Date>();
    events.forEach((event) => {
      const eventDate = new Date(event.startTime * 1000);
      const dateKey = eventDate.toDateString();
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, eventDate);
      }
    });
    return Array.from(dateMap.entries())
      .sort(([, dateA], [, dateB]) => dateA.getTime() - dateB.getTime())
      .map(([dateKey, date]) => {
        const dayNum = date.getDate().toString().padStart(2, '0');
        const weekDay = date.toLocaleDateString('en-US', { weekday: 'short' });
        return {
          id: dateKey,
          label: `${dayNum} - ${weekDay}`,
          date,
        };
      });
  }, [events]);

  const mentorshipSessions: MentorshipSession[] = useMemo(() => {
    const mentorDescriptions = new Map(
      mentorProfiles.map((mentor) => [mentor.name.trim().toLowerCase(), mentor.description]),
    );

    return mentorOfficeHours.map((m) => ({
      id: m.mentorId,
      mentorName: m.mentorName,
      location: m.location,
      startTime: Math.floor(m.startTime / 1000),
      endTime: Math.floor(m.endTime / 1000),
      track: 'Mentor',
      bio: mentorDescriptions.get(m.mentorName.trim().toLowerCase()) || 'No bio provided yet.',
      topics: [],
      contact: '',
    }));
  }, [mentorOfficeHours, mentorProfiles]);

  const hasInitialSelection = useRef(false);
  useEffect(() => {
    if (!hasInitialSelection.current && eventDays.length > 0) {
      const todayEntry = eventDays.find((day) => isToday(day.date));
      if (todayEntry) setSelectedDay(todayEntry.id);
      hasInitialSelection.current = true;
    }
  }, [eventDays]);

  const activeItems = useMemo(() => {
    if (scheduleMode === 'events') return events;
    if (scheduleMode === 'shifts') return shifts;
    return mentorshipSessions;
  }, [scheduleMode, events, mentorshipSessions, shifts]);

  const filteredItems = useMemo(() => {
    let data = [...activeItems];
    
    if (selectedDay) {
      data = data.filter((item) => new Date(item.startTime * 1000).toDateString() === selectedDay);
    }
    
    if (scheduleMode === 'events' && selectedSave) {
      data = (data as Event[]).filter((event) => savedEventIds.has(event.eventId));
    }
    
    return data.sort((a, b) => a.startTime - b.startTime);
  }, [activeItems, selectedDay, selectedSave, scheduleMode, savedEventIds]);


  const hasAutoScrolled = useRef(false);
  const lastHandledFocusRequestId = useRef<string | null>(null);

  useEffect(() => {
    if (hasAutoScrolled.current || filteredItems.length === 0 || !flatListRef.current) return;

    // Only scroll if we're currently viewing today's events
    const now = Date.now() / 1000; 
    const todayString = new Date(now * 1000).toDateString();
    if (selectedDay !== todayString) return;

    const LOOKBACK_SECONDS = 30 * 60;

    let targetIndex = filteredItems.findIndex((item: any) => {
      const endTime = item.endTime
        ? item.endTime > 9999999999
          ? item.endTime / 1000
          : item.endTime
        : item.startTime + 3600;
        return (
          item.startTime <= now &&
          item.startTime >= now - LOOKBACK_SECONDS &&
          endTime > now
        );
    });

    // Fallback: next event that hasn't started yet
    if (targetIndex === -1) {
      targetIndex = filteredItems.findIndex((item: any) => item.startTime > now);
    }

    // Last fallback: just go to the closest event to now
    if (targetIndex === -1) {
      let closestDiff = Infinity;
      filteredItems.forEach((item: any, i: number) => {
        const diff = Math.abs(item.startTime - now);
        if (diff < closestDiff) { closestDiff = diff; targetIndex = i; }
      });
    }


    if (targetIndex > 0) {
      const expectedLength = filteredItems.length;
      setTimeout(() => {
        if (!flatListRef.current) return;

        if (targetIndex >= expectedLength) return;
        flatListRef.current.scrollToIndex({
          index: targetIndex,
          animated: true,
          viewPosition: 0.15,
        });
      }, 400);
    }

    hasAutoScrolled.current = true;
  }, [filteredItems]);

  useEffect(() => {
    const focusEvent = typeof params.focusEvent === "string" ? params.focusEvent : undefined;
    const focusEventId = typeof params.focusEventId === "string" ? params.focusEventId : undefined;
    const focusRequestId =
      typeof params.focusRequestId === "string"
        ? params.focusRequestId
        : focusEventId ?? focusEvent ?? null;

    if ((!focusEvent && !focusEventId) || !focusRequestId || events.length === 0) return;
    if (lastHandledFocusRequestId.current === focusRequestId) return;

    const normalized = focusEvent?.trim().toLowerCase();
    // Prefer stable backend ids for deep-link focus; fall back to title matching while mappings are being filled in.
    const matched =
      (focusEventId ? events.find((ev) => ev.eventId === focusEventId) : undefined) ??
      (normalized ? events.find((ev) => ev.name?.trim().toLowerCase() === normalized) : undefined);
    if (!matched) return;

    lastHandledFocusRequestId.current = focusRequestId;
    setScheduleMode("events");
    setSaveValue(false);

    const matchedDate = new Date(matched.startTime * 1000).toDateString();
    setSelectedDay(matchedDate);

    requestAnimationFrame(() => {
      handleEventPress(matched);
    });
  }, [events, params.focusEvent, params.focusEventId, params.focusRequestId]);


  const handleScrollToIndexFailed = useCallback(
    (info: { index: number; highestMeasuredFrameIndex: number; averageItemLength: number }) => {
      const offset = info.averageItemLength * info.index;
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset, animated: true });
      }, 200);
    },
    [],
  );

  // --- Render Functions ---

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const renderMentorCard = (m: MentorshipSession) => {
    return (
      <>
        <Pressable onPress={() => handleMentorPress(m)}>
          <ImageBackground source={require('../../assets/schedule/event-card.png')} style={styles.mentorCard} resizeMode="stretch">
            <View style={styles.mentorHeaderRow}>
              <Text style={styles.mentorName} numberOfLines={2}>
                {m.mentorName}
              </Text>

              {!!m.track && (
                <View style={styles.mentorTrackPill}>
                  <Text style={styles.mentorTrackText}>{m.track}</Text>
                </View>
              )}
            </View>

            <Text style={styles.mentorInfo}>
              {formatTime(m.startTime)} - {formatTime(m.endTime)}
            </Text>
            <Text style={styles.mentorInfo}>{m.location}</Text>

            <Text style={styles.mentorMore}>Tap for details</Text>
          </ImageBackground>
        </Pressable>
      </>
    );
  };

  const renderEvent = ({ item, index }: { item: any; index: number }) => {
    const previousItem = filteredItems[index - 1];

    // Check if we need to show a day header (only when viewing all events)
    const currentDate = new Date(item.startTime * 1000);
    const previousDate = previousItem ? new Date(previousItem.startTime * 1000) : null;
    const showDayHeader = !selectedDay && (index === 0 || (previousDate && currentDate.toDateString() !== previousDate.toDateString()));
    
    const dayHeaderText = currentDate.toLocaleDateString('en-US', { 
      weekday: 'long'
    });

    if (scheduleMode === 'events' || scheduleMode === 'shifts') {
      const ev = item as Event;
      return (
        <View>
          {showDayHeader && (
            <Text style={styles.dayHeader}>{dayHeaderText}</Text>
          )}
          <EventCard
            event={ev}
            onPress={handleEventPress}
            handleSave={handleSave}
            onShowMenu={handleShowMenu}
            saved={savedEventIds.has(ev.eventId)}
            hideSave={scheduleMode === 'shifts'}
          />
        </View>
      );
    }

    const m = item as MentorshipSession;
    return (
      <View style={{ marginHorizontal: 18, marginBottom: 18 }}>
        {showDayHeader && (
          <Text style={[styles.dayHeader, { marginLeft: 2 }]}>{dayHeaderText}</Text>
        )}
        {renderMentorCard(m)}
      </View>
    );
  };

  // --- Loading/Error/Empty States ---
  const isLoading = (eventsLoading && scheduleMode === 'events') || (mentorsLoading && scheduleMode === 'mentorship') || (shiftsLoading && scheduleMode === 'shifts');
  const isError = (eventsError && scheduleMode === 'events') || (mentorsError && scheduleMode === 'mentorship') || (shiftsError && scheduleMode === 'shifts');

  const noSavedEvents = selectedSave && view === 'list' && savedEventIds.size === 0;

  return (
    <Background>
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Schedule</Text>
            <TouchableOpacity accessibilityLabel="Profile" onPress={() => router.push("/Profile")}>
              <ProfileSvg width={41} height={41} color="#000" />
            </TouchableOpacity>
          </View>
          <EventTabs
            activeTab={scheduleMode}
            onTabPress={(mode) => {
              setScheduleMode(mode as ScheduleMode);
              setSaveValue(false);
              setSelectedDay(null);
            }}
            showShifts={isStaff}
            view={view}
            onViewPress={setView}
          />
        </View>

        {view === 'list' && !noSavedEvents && (
          <EventHeader eventDays={eventDays} selectedDay={selectedDay} setSelectedDay={setSelectedDay} />
        )}

        {/* --- Render Content Logic --- */}
        {isRefreshing ? (
             <View style={{ marginTop: 300 }}>
                <ActivityIndicator size="large" color="#000" />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
        ) : isLoading && filteredItems.length ===0 ? (
             <View style={{ marginTop: 300 }}>
                 <ActivityIndicator size="large" color="#000" />
                 <Text style={styles.emptyText}>Loading...</Text>
             </View>
        ) : isError ? (
             <View style={styles.emptyContainer}>
                 <Text style={styles.emptyText}>Error fetching data</Text>
                 <TouchableOpacity onPress={() => scheduleMode === 'events' ? refetchEvents() : scheduleMode === 'mentorship' ? refetchMentors() : refetchShifts()} style={styles.retryButton}>
                    <Text style={styles.retryText}>Retry</Text>
                 </TouchableOpacity>
             </View>
        ) : noSavedEvents ? (
             <View style={styles.container}>
                 <Text style={[styles.dayHeader, { marginTop: 20 }]}>Saved Events</Text>
                 <View style={styles.emptyContainer}>
                    <Image source={require('../../assets/schedule/tumbleweed.png')} style={styles.tumbleweed} />
                    <Text style={styles.emptyText}>No saved events yet</Text>
                    <Text style={styles.emptyMessage}>Events you save will show up here.</Text>
                    <TouchableOpacity onPress={() => setSaveValue(false)} style={styles.retryButton}>
                      <Text style={styles.retryText}>Browse Events</Text>
                    </TouchableOpacity>
                 </View>
             </View>
        ) : view === 'calendar' && activeItems.length > 0 ? (
            <CalendarView
                key={scheduleMode}
                days={eventDays}
                items={activeItems}
                isFaded={(item) => selectedSave && 'eventId' in item && !savedEventIds.has(item.eventId)}
                onPressItem={(item) => ('eventId' in item ? handleEventPress(item) : handleMentorPress(item))}
                onRefresh={onRefresh}
            />
        ) : (
            <FlatList
                ref={flatListRef}
                data={filteredItems}
                renderItem={renderEvent}
                keyExtractor={(item: any) => item.eventId || item.id || item.name + item.startTime}
                onScrollToIndexFailed={handleScrollToIndexFailed}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={onRefresh}
                        tintColor="#000"
                    />
                }
                
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    {scheduleMode === "mentorship" && mentorsGuest ? (
                      <>
                        <Text style={styles.emptyText}>Log in to see mentors</Text>
                        <TouchableOpacity
                          onPress={() => router.push("/AuthScreen")}
                          style={styles.retryButton}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.retryText}>Log in</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <Text style={styles.emptyText}>
                        {scheduleMode === "mentorship"
                          ? "No mentors found."
                          : scheduleMode === "shifts"
                            ? "No shifts assigned."
                            : selectedSave
                              ? "No saved events."
                              : "No events found."}
                      </Text>
                    )}
                  </View>
                }
            />
        )}

        {scheduleMode === 'events' && (
          <Pressable style={styles.savedButton} accessibilityState={{ selected: selectedSave }} onPress={() => setSaveValue(!selectedSave)}>
            <ImageBackground source={require('../../assets/schedule/saved-button.png')} style={styles.savedButtonBox}>
              {selectedSave ? <SavedIcon width={24} height={24} /> : <UnsavedIcon width={24} height={24} />}
              <Text style={styles.savedButtonText}>Saved</Text>
            </ImageBackground>
          </Pressable>
        )}

        {selectedEvent && (
          <EventDetailModal
            visible={modalVisible}
            event={selectedEvent}
            onClose={() => setModalVisible(false)}
            handleSave={handleSave}
            saved={savedEventIds.has(selectedEvent.eventId)}
          />
        )}

        <MenuModal 
            visible={menuModalVisible} 
            event={selectedEventForMenu} 
            onClose={() => setMenuModalVisible(false)} 
        />

        <MentorDetailModal
          visible={mentorModalVisible}
          session={selectedMentorSession}
          guest={mentorsGuest}
          onClose={() => setMentorModalVisible(false)}
          onLoginPress={() => router.push("/AuthScreen")}
        />

      </View>
    </Background>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1,
  },
  
  header: { paddingLeft: 18, paddingRight: 15, paddingBottom: 11, gap: 13, backgroundColor: '#eaeaea' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '700', color: '#000' },

  savedButton: { position: 'absolute', right: 8, bottom: 10 },
  savedButtonBox: { width: 103, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  savedButtonText: { fontSize: 16, color: '#000' },

  tumbleweed: { width: 124, height: 124, marginBottom: 20 },
  emptyMessage: { fontSize: 14, color: '#000', marginTop: 8, marginBottom: 10 },

  listContent: {
    paddingBottom: 100, 
    minHeight: 800,
  },
  
  

  // --- Day Header Style ---
  dayHeader: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
    marginLeft: 20,
    marginBottom: 10,
  },

  // --- Mentor Card Styles ---
  mentorCard: {
    padding: 20,
  },
  mentorHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  mentorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  mentorTrackPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 100,
    backgroundColor: '#e3e3e3',
    alignSelf: 'flex-start',
  },
  mentorTrackText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#222',
  },
  mentorInfo: {
    marginTop: 8,
    fontSize: 16,
    color: '#000',
  },
  mentorMore: {
    marginTop: 10,
    fontSize: 14,
    color: '#515151',
  },

  // --- Empty / Loading States ---
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginTop: height / 5,
  },
  emptyText: {
    color: '#000',
    fontSize: 18,
    textAlign: 'center',
    fontWeight: "600"
  },
  retryButton: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#000',
    borderRadius: 20,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
});
