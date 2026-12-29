import React from 'react';
import { View, Text, StyleSheet, Pressable, TouchableOpacity, Image } from 'react-native';
import { Event } from '../../types';
import SavedIcon from '../../assets/schedule/bookmark-filled.svg';
import UnsavedIcon from '../../assets/schedule/bookmark.svg';

const EventCardImage = require('../../assets/schedule/event-card.png');
const CARD_HEIGHT = 160;

interface EventCardProps {
  event: Event;
  onPress: (event: Event) => void;
  handleSave: (eventId: string) => void;
  saved: boolean;
  onShowMenu: (event: Event) => void;
  hideSave?: boolean;
}

export const formatType = (type: string) => type.charAt(0) + type.slice(1).toLowerCase();

const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp * 1000);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

export function EventCard({ event, onPress, handleSave, saved, onShowMenu, hideSave = false }: EventCardProps) {
  return (
    <View style={styles.outerContainer}>

      {/* Main Card Wrapper (Fixed Size) */}
      <Pressable
        onPress={() => onPress(event)}
        style={({ pressed }) => [
          styles.cardWrapper,
          pressed && styles.pressed
        ]}
      >
        <Image
          source={EventCardImage}
          style={{
            width: "100%",
            height: "100%"
          }}
          resizeMode = "stretch"
        />

        {/* B. Content Overlay (Absolute positioning over SVG) */}
        <View style={styles.contentOverlay}>

          <View>
            {/* Title */}
            <Text
              key={event.eventId}
              numberOfLines={2}
              adjustsFontSizeToFit
              ellipsizeMode="tail"
              style={styles.title}
            >
              {event.name}
            </Text>

            {/* Pill Row */}
            <View style={styles.pillRow}>
               <View style={styles.pill}>
                 <Text style={styles.pillText}>{event.points || 0} pts</Text>
               </View>
               {event.eventType === 'MEAL' ? (
                 <TouchableOpacity
                   style={styles.pill}
                   onPress={() => onShowMenu(event)}
                   activeOpacity={0.6}
                   hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                 >
                   <Text style={styles.pillText}>Show Menu</Text>
                 </TouchableOpacity>
               ) : (
                 <View style={styles.pill}>
                   <Text style={styles.pillText}>{formatType(event.eventType || 'General')}</Text>
                 </View>
               )}
            </View>
          </View>

          <View style={styles.bottomInfo}>
            {/* Time Info */}
            <Text style={styles.timeText}>
               {formatTime(event.startTime)} - {formatTime(event.endTime)}
            </Text>

            {/* Location */}
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.locationText}
            >
               {event.locations?.[0]?.description || 'Siebel 1st Floor'}
            </Text>
          </View>

        </View>

        {/* Shifts should not show save button */}
        {!hideSave && (
          <Pressable
            style={styles.saveButton}
            onPress={() => handleSave(event.eventId)}
            hitSlop={10}
            >
            {saved? (
              <SavedIcon width={24} height={24} />
            ) : (
              <UnsavedIcon width={24} height={24} />
            )}
          </Pressable>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    marginHorizontal: 18,
    marginBottom: 18,
  },
  // The Card itself
  cardWrapper: {
    height: CARD_HEIGHT,
    position: 'relative', // Context for absolute children
  },
  // The save buttons
  saveButton: {
    position: "absolute",
    top: 0,
    zIndex:3,
    width:44,
    right: 2,
    height:44,
    justifyContent: "center",
    alignItems: "center",
  },
  
  pressed: {
    opacity: 0.95,
    transform: [{ scale: 0.98 }],
  },

  contentOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20, // Inner padding
    paddingVertical: 12,
    justifyContent: 'center',
  },

  // -- Typography --
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    marginBottom: 7,
    maxWidth: '90%',
  },
  
  // -- Pills --
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    backgroundColor: '#e3e3e3',
    borderRadius: 13,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  pillText: { color: '#000', fontSize: 14 },

  // -- Info --
  bottomInfo: {
    marginTop: 10,
  },
  timeText: {
    fontSize: 16,
    color: '#000',
    marginBottom: 7,
  },
  locationText: {
    fontSize: 16,
    color: '#000',
  },
});
