import React, { useState } from 'react';
import { 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  Image, 
  ScrollView, 
  View, 
  Pressable, 
} from 'react-native';
import { Event } from '../../types';
import Saved from "../../assets/schedule/bookmark-filled.svg";
import Unsaved from "../../assets/schedule/bookmark.svg";
import { usePhoneFrame } from "../../lib/layout";
import MenuModal from './MenuModal';
import { formatType } from './EventCard';

interface FullScreenModalProps {
  visible: boolean;
  event: Event;
  onClose: () => void;
  handleSave: (eventId: string) => void;
  saved: boolean;
}

// Formatting helper
const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp * 1000);
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
};

export default function EventDetailModal({ visible, event, onClose, handleSave, saved }: FullScreenModalProps) {
  const [isMapFullScreen, setIsMapFullScreen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const frame = usePhoneFrame();
  if (!event) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, {width: frame.width, alignSelf: "center"}]}>
        <Pressable style={styles.backdropPressable} onPress={onClose} />
        
        <View style={styles.cardWrapper}>

          {/* Main Content Card */}
          <View style={styles.mainCard}>
            
              <View style={styles.buttonsContainer}>
              <TouchableOpacity onPress={() => { onClose(); }} style={styles.closeButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                  <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleSave(event.eventId)} style={styles.saveButton} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
                  {saved ? <Saved width={24} height={24} /> : <Unsaved width={24} height={24} />}
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}> 
              
              <View style={styles.headerSection}>
                  <View style={styles.titleContainer}>
                    <Text style={styles.title}>
                      {event.name}
                    </Text>
                    <View style={styles.pillRow}>
                      <View style={styles.pill}>
                        <Text style={styles.pillText}>{event.points || 0} pts</Text>
                      </View>
                      <TouchableOpacity style={styles.pill} disabled={event.eventType !== 'MEAL'} onPress={() => setMenuVisible(true)}>
                        <Text style={styles.pillText}>
                          {event.eventType === 'MEAL' ? 'Show Menu' : formatType(event.eventType || 'General')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.infoText}>
                      {formatTime(event.startTime)} - {formatTime(event.endTime)}
                  </Text>
                  <Text style={styles.infoText}>
                      {event.locations[0]?.description || 'Siebel 1st Floor'}
                  </Text>

                  <Text style={styles.descriptionLabel}>
                        {event.description}
                  </Text>
              </View>

              {/* Simple Map Image (No Zoom) */}
              {event.mapImageUrl && (
                <View>
                  <TouchableOpacity 
                    style={styles.mapContainer} 
                    onPress={() => setIsMapFullScreen(true)}
                    activeOpacity={0.9}
                  >
                    <Image
                        source={{ uri: event.mapImageUrl }}
                        style={styles.mapImage}
                        resizeMode="contain"
                    />
                  </TouchableOpacity>
                  <Text style={styles.expandText}>Tap To Enlarge</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </View>

      <MenuModal visible={menuVisible} event={event} onClose={() => setMenuVisible(false)} />

      {/* Full Screen Map Modal */}
      {event.mapImageUrl && (
        <Modal
          visible={isMapFullScreen}
          transparent={false}
          animationType="slide"
          onRequestClose={() => setIsMapFullScreen(false)}
        >
          <View style = {{flex: 1, backgroundColor: "#000", alignItems: "center"}}>
            <View style={[styles.fullScreenContainer, {width: frame.width }]}>
              <TouchableOpacity 
                style={styles.fullScreenCloseButton} 
                onPress={() => setIsMapFullScreen(false)}
              >
                <Text style={styles.fullScreenCloseText}>✕ Close</Text>
              </TouchableOpacity>
              
              <Image
                source={{ uri: event.mapImageUrl }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            </View>
          </View>
          
        </Modal>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropPressable: {
    ...StyleSheet.absoluteFill,
  },
  
  // -- Main Layout Container --
  cardWrapper: {
    width: '100%',
    height: '75%',
  },



  // -- Main Content --
  mainCard: {
    width: '100%',
    height: '100%', 
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 16,
    boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.1)',
  },
  // -- Content Styles --
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    height: 40,
    zIndex: 10,
  },
  saveButton: {
    height: 50,
    minWidth: 50,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  closeButton: {
    height: 50,
    width: 50,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  closeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    opacity: 0.5
  },
  headerSection: {
    marginBottom: 15,
  },
  titleContainer: {
    gap: 6,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#000',
    textAlign: 'center',
    includeFontPadding: false,
    flexShrink: 1,
  },
  // -- Pills --
  pill: {
    backgroundColor: '#e3e3e3',
    borderRadius: 13,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  pillRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  pillText: { color: '#000', fontSize: 14 },
  infoText: {
    fontSize: 16,
    color: '#000',
    textAlign: 'center',
    marginBottom: 7,
  },
  descriptionLabel: {
    marginTop: 15,
    fontSize: 14,
    color: '#575757',
    textAlign: 'center',
    lineHeight: 22,
  },
  mapContainer: {
    marginTop: 15,
    width: '100%',
    height: 200,
    borderRadius: 20,
    backgroundColor: '#d9d9d9',
    overflow: 'hidden',
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  expandText: {
    color: '#333',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'center',
  },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 10,
  },
  fullScreenCloseText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
});
