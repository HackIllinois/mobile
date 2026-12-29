import React, { useState } from 'react';
import { Image, ImageBackground, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePhoneFrame } from '../../lib/layout';
import ChevronDown from '../../assets/schedule/chevron-down.svg';

export type TabMode = 'events' | 'mentorship' | 'shifts';
export type ScheduleView = 'list' | 'calendar';

const VIEWS: ScheduleView[] = ['list', 'calendar'];

interface EventTabsProps {
  activeTab: TabMode;
  onTabPress: (tab: TabMode) => void;
  showShifts?: boolean;
  view: ScheduleView;
  onViewPress: (view: ScheduleView) => void;
}

export default function EventTabs({ activeTab, onTabPress, showShifts = false, view, onViewPress }: EventTabsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { width } = usePhoneFrame();
  const modes: TabMode[] = showShifts ? ['events', 'mentorship', 'shifts'] : ['events', 'mentorship'];

  return (
    <View style={styles.container}>
      <Pressable style={styles.dropdown} hitSlop={12} accessibilityRole="button" onPress={() => setMenuOpen(true)}>
        <Text style={styles.dropdownText}>{activeTab}</Text>
        <ChevronDown width={18} height={18} />
      </Pressable>

      <ImageBackground source={require('../../assets/schedule/view-toggle.png')} style={styles.toggle}>
        {VIEWS.map((option) => (
          <Pressable
            key={option}
            style={styles.toggleOption}
            accessibilityRole="button"
            accessibilityState={{ selected: option === view }}
            onPress={() => onViewPress(option)}
          >
            {option === view && (
              <Image source={require('../../assets/schedule/view-toggle-active.png')} style={styles.toggleImage} resizeMode="stretch" />
            )}
            <Text style={[styles.toggleText, option === view && styles.toggleTextActive]}>{option}</Text>
          </Pressable>
        ))}
      </ImageBackground>

      <Modal visible={menuOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.backdrop} accessibilityLabel="Close menu" onPress={() => setMenuOpen(false)}>
          <View style={[styles.menuPosition, { width, paddingTop: insets.top + 100 }]}>
            <View style={styles.menu}>
              {modes.map((mode) => (
                <Pressable
                  key={mode}
                  style={styles.menuItem}
                  accessibilityRole="button"
                  onPress={() => {
                    setMenuOpen(false);
                    onTabPress(mode);
                  }}
                >
                  <Text style={[styles.menuText, mode === activeTab && styles.menuTextActive]}>{mode}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  dropdown: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dropdownText: { fontSize: 18, color: '#000', textTransform: 'capitalize' },

  toggle: { width: 211, height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  toggleOption: { width: 103, height: 36, alignItems: 'center', justifyContent: 'center' },
  toggleImage: { position: 'absolute', width: 103, height: 36 },
  toggleText: { fontSize: 16, color: '#000', textTransform: 'capitalize' },
  toggleTextActive: { color: '#fff' },

  backdrop: { flex: 1, alignItems: 'center' },
  menuPosition: { paddingHorizontal: 18, alignItems: 'flex-start' },
  menu: {
    minWidth: 150,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#fff',
    boxShadow: '0px 2px 12px rgba(0, 0, 0, 0.18)',
  },
  menuItem: { paddingVertical: 12, paddingHorizontal: 18 },
  menuText: { fontSize: 16, color: '#000', textTransform: 'capitalize' },
  menuTextActive: { fontWeight: '600' },
});
