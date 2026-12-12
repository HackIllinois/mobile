import { useEffect, useRef } from "react";
import { StyleSheet, Animated, Easing, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MAX_APP_WIDTH, getPhoneFrame } from "../../../lib/layout";
import HackIllinoisText from "../../../assets/onboarding/loading/hackillinois-text.svg";

type LoadingScreenProps = {
  onFinish: () => void;
  progress: number;
};

export default function LoadingScreen({ onFinish, progress }: LoadingScreenProps) {
  const { width: windowWidth, height } = getPhoneFrame();
  const width = Math.min(windowWidth, MAX_APP_WIDTH);

  const figmaWidth = 393;
  const figmaHeight = 852;
  const scaleWidth = (size: number) => (width / figmaWidth) * size;
  const scaleHeight = (size: number) => (height / figmaHeight) * size;

  const LOGO_WIDTH = scaleWidth(186);
  const LOGO_HEIGHT = scaleHeight(104);
  const LOGO_TOP = scaleHeight(476);
  const LOGO_LEFT = scaleWidth(104);
  const LOADING_BAR_WIDTH = width * 0.76;
  const LOADING_BAR_TOP = height * 0.75;

  const fadeIn = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const loadingBarWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 600,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();

    // Text fade-in
    Animated.timing(textOpacity, {
      toValue: 1,
      duration: 500,
      delay: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  }, []);

  // Animate loading bar based on progress prop
  useEffect(() => {
    Animated.timing(loadingBarWidth, {
      toValue: progress,
      duration: 200,
      easing: Easing.ease,
      useNativeDriver: false,
    }).start(() => {
      if (progress >= 1) {
        onFinish();
      }
    });
  }, [progress, onFinish]);


  const loadingBarWidthInterpolate = loadingBarWidth.interpolate({
    inputRange: [0, 1],
    outputRange: [0, LOADING_BAR_WIDTH],
  });

  return (
    <Animated.View style={{ flex: 1, opacity: fadeIn }}>
      <LinearGradient
        colors={['#11104A', '#48331dff']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.container}
      >

        {/* HackIllinois logo */}
        <Animated.View
          style={{
            position: 'absolute',
            top: LOGO_TOP,
            left: LOGO_LEFT,
            width: LOGO_WIDTH,
            height: LOGO_HEIGHT,
            opacity: textOpacity,
          }}
        >
          <HackIllinoisText width={LOGO_WIDTH} height={LOGO_HEIGHT} />
        </Animated.View>

        {/* Loading bar */}
        <Animated.View style={[styles.loadingBarContainer, {
          top: LOADING_BAR_TOP,
          width: LOADING_BAR_WIDTH,
        }]}>
          <Animated.View
            style={[
              styles.loadingBarFillWrapper,
              { width: loadingBarWidthInterpolate },
            ]}
          >
            <LinearGradient
              colors={['#6b442eff', '#FDAB60', '#fed06dff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.loadingBarFill}
            />
          </Animated.View>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingBarContainer: {
    position: "absolute",
    alignSelf: "center",
    height: 7,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 20,
    overflow: "hidden",
  },
  loadingBarFillWrapper: {
    height: "100%",
    borderRadius: 20,
    overflow: "hidden",
  },
  loadingBarFill: {
    height: "100%",
    width: "100%",
    borderRadius: 20,
  },
});
