import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image} from 'react-native';
import { getPhoneFrame } from "../../lib/layout";

const { width: SCREEN_WIDTH }= getPhoneFrame();
const dayImage = require("../../assets/schedule/day-tab.png");
const selectedDayImage = require("../../assets/schedule/day-tab-selected.png");

// --- SIZING CONSTANTS ---
const ITEM_WIDTH = Math.min(SCREEN_WIDTH * 0.27, 104);
const ITEM_HEIGHT = 59;

// --- Types ---
export interface EventDay {
  id: string;
  label: string; 
  date: Date;
}

interface EventHeaderProps {
  eventDays: EventDay[];
  selectedDay: string | null;
  setSelectedDay: (id: string | null) => void;
}

export const EventHeader: React.FC<EventHeaderProps> = ({
  eventDays,
  selectedDay,
  setSelectedDay,
}) => {

  const isToday = (d: Date) => {
    const today = new Date();
    return (
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate()
    );
  };

  const handleDayPress = (dayId: string) => {
    if (selectedDay === dayId) {
      setSelectedDay(null);
    } else {
      setSelectedDay(dayId);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {/* Render Date Buttons */}
        {eventDays.map((day) => {
          const isSelected = selectedDay === day.id;
          const isTodayDate = isToday(day.date);
          const [dayNum, weekDay] = day.label.split(' - '); 

          return (
            <View key={day.id} style={[styles.dayWrapper, { width: ITEM_WIDTH, height: ITEM_HEIGHT }]}>
              {/* Background Layer */}
              <View style={styles.dayBackground}>
                <Image 
                  source={isSelected? selectedDayImage : dayImage}
                  style={{
                      width: ITEM_WIDTH,
                      height: ITEM_HEIGHT,
                      resizeMode: "stretch"
                    }}
                  />
              </View>

              {/* Foreground Layer */}
              <TouchableOpacity
                style={styles.dayButtonOverlay}
                onPress={() => handleDayPress(day.id)}
                activeOpacity={0.7}
              >
                {isTodayDate ? (
                   <Text style={[styles.textBase, styles.textBlack]}>Today</Text>
                ) : (
                  <View style={styles.dateStack}>
                    <Text style={[styles.dateText, styles.textBlack]}>{dayNum}</Text>
                    <Text style={[styles.dayText, styles.textBlack]}>{weekDay}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
      
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    width: '100%',
    paddingHorizontal: 18,
  },
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  dayWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  dayButtonOverlay: {
    zIndex: 2,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2, 
  },
  
  // -- Text Styles --
  dateStack: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  textBase: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  dayText: {
    fontSize: 13,
    marginTop: 2,
    textAlign: 'center',
  },
  textBlack: {
    color: '#000000', 
  },
});