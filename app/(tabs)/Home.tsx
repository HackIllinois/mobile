import React, { useEffect, useState } from "react";
import { View, Text, Image, ImageBackground, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";


import CalendarIcon from "../../assets/home/Calendar.svg";
import { getTimeRemaining } from "../../components/home/countdown";
import { useEvents } from "../../lib/fetchEvents";
import { Event } from "../../types";


//PALCE HOLDER TIMES UNTIL WE GET FINAL EVENT DATES
const HACKILLINOIS_START = new Date("2027-02-26T16:00:00-06:00");
const EVENT_END = new Date("2027-02-28T16:00:00-06:00");
//confirm this
const RESOURCES_URL = "https://app.notion.com/p/hackillinois2026/Resources-3bddb375bfa8807bb0befca571f07c44";

type Milestone = {label: string, start: Date};
const MILESTONES: Milestone[] = [
  { label: "Event Check-in", start: HACKILLINOIS_START },
  { label: "Scavenger Hunt", start: new Date("2027-02-26T16:30:00-06:00") },
  { label: "Opening Ceremony", start: new Date("2027-02-26T18:00:00-06:00") },
  { label: "Hacking", start: new Date("2027-02-26T19:00:00-06:00") },
  { label: "Project Showcase", start: new Date("2027-02-28T10:00:00-06:00") },
  { label: "Closing Ceremony", start: EVENT_END },
];
// where is the horse relative to main timeline stops
const getCurrentPosition = (now: Date): {current?: Milestone; next?: Milestone} =>{
  const started = MILESTONES.filter((m)=> m.start <= now).length;
  return { current: MILESTONES[started-1], next: MILESTONES[started]};
}
//preview events that are within a hour
const getGlanceEvents = (event:Event[], now: Date) =>{
  const t = now.getTime()/1000;
  return event
  .filter((e)=>e.endTime > t && e.startTime <= t + 3600) 
  .sort((a,b) => a.startTime - b.startTime)
  .map((event) => ({ event, isLive: event.startTime<=t}));
};


const getNow = () => new Date;
const formatTime = (num: number) => String(num).padStart(2, "0");

export default function HomeScreen(){
  const router = useRouter();
  const {events, loading, error} = useEvents();
  const [now, setNow] = useState(getNow);

  useEffect(() => {
    const id = setInterval(()=> setNow(getNow), 1000);
    return () => clearInterval(id);
  }, []);

  const before = now < HACKILLINOIS_START;
  const { days, hours, minutes, seconds } = getTimeRemaining(
    before ? HACKILLINOIS_START : EVENT_END, now
  );
  const glance = getGlanceEvents(events, now);
  const { current, next } = getCurrentPosition(now);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ImageBackground source={require("../../assets/home/top-bar.png")} style={styles.topButtons}>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => WebBrowser.openBrowserAsync(RESOURCES_URL)}>
          <ImageBackground source={require("../../assets/home/button-resources.png")} style={styles.button}>
            <Text style={styles.buttonText}>RESOURCES</Text>
          </ImageBackground>
        </Pressable>
        <ImageBackground source={require("../../assets/home/button-logo.png")} style={[styles.button, styles.logo]}>
          <Text style={styles.buttonText}>LOGO</Text>
        </ImageBackground>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => router.push("/Profile")}>
          <ImageBackground source={require("../../assets/home/button-profile.png")} style={styles.button}>
            <Text style={styles.buttonText}>PROFILE</Text>
          </ImageBackground>
        </Pressable>
      </ImageBackground>

      <ImageBackground source={require("../../assets/home/timer-box.png")} style={styles.timer} imageStyle={styles.boxImage}>
        <Chains top={-128} />
        <Chains top={-64} />
        <Text style={styles.text}>
          {before ? "Forge your Frontier in: " : "Submissions in: "}
        </Text>
        <Text style={styles.timerText}>
          {before
            ? `${formatTime(days)}days ${formatTime(hours)}hr ${formatTime(minutes)}min ${formatTime(seconds)}s`
            : `${formatTime(days * 24 + hours)}hr ${formatTime(minutes)}min ${formatTime(seconds)}s`}
        </Text>
      </ImageBackground>

      <View style={styles.chainGap}>
        <Chains top={-35} />
      </View>

      <ImageBackground source={require("../../assets/home/panel.png")} style={styles.panel} imageStyle={styles.boxImage} resizeMode="stretch">
        <Text style={styles.panelTitle}>HackIllinois At A Glance</Text>
        <ScrollView contentContainerStyle={styles.rows}>
          {loading && <Text style={styles.message}>Loading events...</Text>}
          {!loading && glance.length === 0 && (
            <Text style={styles.message}>
              {error ? "Could not load events" : "No events within the next Hour!"}
            </Text>
          )}
          {glance.map(({ event, isLive }) => (
            <ImageBackground
              key={event.eventId}
              source={require("../../assets/home/event-box.png")}
              style={styles.row}
              resizeMode="stretch"
            >
              <Text style={styles.rowName} numberOfLines={1}>{event.name}</Text>
              {isLive && (
                <ImageBackground source={require("../../assets/home/live-pill.png")} style={styles.live}>
                  <Text style={styles.liveText}>LIVE!</Text>
                </ImageBackground>
              )}
              <Pressable
                hitSlop={12}
                onPress={() =>
                  router.push({
                    pathname: "/Event",
                    params: { focusEventId: event.eventId, focusRequestId: String(Date.now()) },
                  })
                }
              >
                <CalendarIcon width={22} height={21} />
              </Pressable>
            </ImageBackground>
          ))}
        </ScrollView>
      </ImageBackground>

      <View style={styles.scene}>
        <Image source={require("../../assets/home/ground.png")} style={styles.ground} resizeMode="stretch" />
        {current && (
          <ImageBackground source={require("../../assets/home/sign-current.png")} style={[styles.sign, styles.signLeft]}>
            <Text style={styles.text}>{current.label}</Text>
          </ImageBackground>
        )}
        {next ? (
          <>
            <ImageBackground source={require("../../assets/home/sign-next.png")} style={[styles.sign, styles.signRight]}>
              <Text style={styles.text}>{next.label}</Text>
            </ImageBackground>
            <Image source={require("../../assets/home/horse-running.png")} style={styles.horseRunning} />
          </>
        ) : (
          <>
            <Image source={require("../../assets/home/horse-sleeping.png")} style={styles.horseSleeping} />
            <ImageBackground source={require("../../assets/home/finish.png")} style={styles.finish}>
              <Text style={[styles.text, styles.finishText]}>Finish!</Text>
            </ImageBackground>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

function Chains({ top }: { top: number }) {
  return (
    <View style={[styles.chains, { top }]} pointerEvents="none">
      <Image source={require("../../assets/home/chain.png")} style={styles.chain} />
      <Image source={require("../../assets/home/chain.png")} style={styles.chain} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", backgroundColor: "#d2d2d2" },
  boxImage: { width: "100%" },
  text: { fontSize: 16, color: "#000", textAlign: "center" },

  topButtons: { flexDirection: "row", gap: 9, padding: 7 },
  button: { width: 62, height: 26, alignItems: "center", justifyContent: "center" },
  logo: { width: 73 },
  buttonText: { fontSize: 8.5, color: "#000" },

  timer: { width: "87%", aspectRatio: 342 / 116, alignItems: "center", justifyContent: "center", gap: 10 },
  timerText: { fontSize: 25, color: "#000" },

  chains: { position: "absolute", width: "100%", flexDirection: "row", justifyContent: "space-between" },
  chain: { width: 70, height: 70 },
  chainGap: { width: "87%", height: 35, marginBottom: -10, overflow: "hidden", zIndex: 1 },

  panel: { flex: 1, width: "87%" },
  panelTitle: { fontSize: 16, color: "#000", marginTop: 18, marginLeft: 15, marginBottom: 12 },
  message: { textAlign: "center", marginTop: 20, fontSize: 16, color: "#000" },
  rows: { paddingHorizontal: 25, paddingVertical: 10, gap: 22 },
  row: { height: 48, flexDirection: "row", alignItems: "center", gap: 9, paddingLeft: 15, paddingRight: 9 },
  rowName: { flex: 1, fontSize: 16, color: "#000" },
  live: { width: 48, height: 17, alignItems: "center", justifyContent: "center" },
  liveText: { fontSize: 12, color: "#000" },

  scene: { width: "100%", height: 170, marginTop: 22 },
  ground: { position: "absolute", bottom: 0, width: "100%", height: 81 },
  sign: { position: "absolute", bottom: 40, width: 146, justifyContent: "center" },
  signLeft: { left: 16, height: 130, paddingBottom: 79 },
  signRight: { right: 13, height: 114, paddingBottom: 63 },
  horseRunning: { position: "absolute", left: 34, bottom: 31, width: 98, height: 98 },
  horseSleeping: { position: "absolute", right: 14, bottom: 47, width: 109, height: 62 },
  finish: { position: "absolute", right: 25, bottom: 33, width: 121, height: 130, justifyContent: "center", paddingBottom: 55 },
  finishText: { transform: [{ rotate: "12deg" }] },
});
