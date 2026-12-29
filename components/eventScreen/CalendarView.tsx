import React, { useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Event } from '../../types';
import { EventDay } from './EventHeader';
import { MentorshipSession } from './MentorDetailModal';

type ScheduleItem = Event | MentorshipSession;
//positioning of each event block
type Block = { item: ScheduleItem; top: number; height: number; left: number };

//height of one hour. figma grid (1512px / 24 hours) update as necessary
const HOUR_HEIGHT = 63;
const MIN_BLOCK_HEIGHT = 32;
const TITLE_HEIGHT = 17;

const formatTime = (date: Date) =>
  date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(':00', '');


const getDayBlocks = (items: ScheduleItem[], dayId: string) => {
  //carryover events go to the next day
  const dayStart = new Date(dayId).getTime() / 1000;
  const dayEnd = dayStart + 24 * 3600;
  const toPixels = (time: number) => ((time - dayStart) / 3600) * HOUR_HEIGHT;
  const blocks: Block[] = [];

  //sort and determine where each event block goes, overlapping events should still remain visible
  items
    .filter((item) => item.startTime < dayEnd && (item.startTime >= dayStart || item.endTime > dayStart))
    .sort((a, b) => a.startTime - b.startTime)
    .forEach((item) => {
      const start = toPixels(Math.max(item.startTime, dayStart));
      const end = Math.max(toPixels(Math.min(item.endTime, dayEnd)), start + MIN_BLOCK_HEIGHT);
      //+ 1 so back to back events don't count as overlapping from rounding
      const overlapping = blocks.filter((block) => block.top + block.height > start + 1);
      //move below the titles of the blocks it overlaps
      const top = Math.max(start, ...overlapping.map((block) => block.top + TITLE_HEIGHT));
      blocks.push({ item, top, height: Math.max(end - top, TITLE_HEIGHT), left: Math.min(overlapping.length, 3) * 6 });
    });

  return blocks;
};

interface CalendarViewProps {
  days: EventDay[];
  items: ScheduleItem[];
  isFaded: (item: ScheduleItem) => boolean; //when events are saved, the other events are faded
  onPressItem: (item: ScheduleItem) => void;
  onRefresh: () => void;
}

export default function CalendarView({ days, items, isFaded, onPressItem, onRefresh }: CalendarViewProps) {
  //open a hour before the current time or 8 am on default
  const [startOffset] = useState(() => {
    const now = new Date();
    const isEventDay = days.some((day) => day.id === now.toDateString());
    return { x: 0, y: (isEventDay ? Math.max(now.getHours() - 1, 0) : 8) * HOUR_HEIGHT };
  });

  return (
    <View style={styles.container}>
      <View style={styles.dayRow}>
        {days.map((day) => {
          const [dayNum, weekDay] = day.label.split(' - ');
          return (
            <View key={day.id} style={styles.dayLabel}>
              <Text style={styles.dayNum}>{dayNum}</Text>
              <Text style={styles.weekDay}>{weekDay}</Text>
            </View>
          );
        })}
      </View>

      <ScrollView
        contentOffset={startOffset}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor="#000" />}
      >
        <View style={styles.grid}>
          <Image source={require('../../assets/schedule/calendar-grid.png')} style={styles.gridImage} resizeMode="stretch" />
          {/* Draw out hourly labels*/}
          {Array.from({ length: 24 }, (_, hour) => (
            <Text key={hour} style={[styles.hourText, { top: hour * HOUR_HEIGHT - 7 }]}>{formatTime(new Date(2027, 0, 1, hour))}</Text>
          ))}
          {/* Draw out each block's day */}
          {days.map((day) => (
            <View key={day.id} style={styles.column}>
              {getDayBlocks(items, day.id).map(({ item, top, height, left }, index, blocks) => {
                const isEvent = 'eventId' in item;
                const title = isEvent ? item.name : item.mentorName;
                const location = isEvent ? item.locations?.[0]?.description || 'Siebel 1st Floor' : item.location;
                const nextTop = blocks[index + 1]?.top ?? Infinity; //how much of this block shows before the next one covers it
                const visibleHeight = Math.min(height, nextTop - top);
                return (
                  <Pressable
                    key={`${title}-${item.startTime}`}
                    style={[styles.block, { top, height, left }]}
                    accessibilityRole="button"
                    onPress={() => onPressItem(item)}
                  >
                    <View style={[styles.blockFill, index % 2 === 1 && styles.darkFill, isFaded(item) && styles.faded]}>
                      {/* show time and location only if there is room */}
                      <Text style={styles.blockTitle} numberOfLines={visibleHeight < 56 ? 1 : 2}>{title}</Text>
                      {visibleHeight >= 28 && (
                        <Text style={styles.blockInfo} numberOfLines={1}>
                          {formatTime(new Date(item.startTime * 1000))} - {formatTime(new Date(item.endTime * 1000))}
                        </Text>
                      )}
                      {visibleHeight >= 56 && <Text style={styles.blockInfo} numberOfLines={1}>{location}</Text>}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dayRow: { flexDirection: 'row', height: 65, paddingLeft: 50, borderBottomWidth: 1, borderColor: '#d9d9d9' },
  dayLabel: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayNum: { fontSize: 16, fontWeight: '600', color: '#000' },
  weekDay: { fontSize: 13, color: '#515151' },

  content: { paddingTop: 12, paddingBottom: 60 },
  grid: { flexDirection: 'row', height: HOUR_HEIGHT * 24, paddingLeft: 50 },
  gridImage: { ...StyleSheet.absoluteFill, left: 50, width: undefined, height: HOUR_HEIGHT * 24 },
  hourText: { position: 'absolute', left: 0, width: 42, fontSize: 12, color: '#515151', textAlign: 'right' },
  column: { flex: 1, marginHorizontal: 4 },

  block: { position: 'absolute', right: 0, borderRadius: 8, borderWidth: 1, borderColor: '#fff', backgroundColor: '#fff' },
  blockFill: { flex: 1, borderRadius: 8, overflow: 'hidden', paddingHorizontal: 6, backgroundColor: '#d9d9d9' },
  darkFill: { backgroundColor: '#a8a8a8' },
  faded: { opacity: 0.45 },
  blockTitle: { fontSize: 12, fontWeight: '600', color: '#000' },
  blockInfo: { fontSize: 10, color: '#323232' },
});
