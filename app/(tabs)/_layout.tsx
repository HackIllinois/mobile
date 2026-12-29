import { useEffect } from "react";
import { Tabs, usePathname, useRouter } from "expo-router";
import { TouchableOpacity, View, StyleSheet, Alert, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import ProfileSvg from "../../assets/profile.svg";
import LogoutButtonSvg from "../../assets/profile/profile-screen/logout-button.svg";
import { CurvedTabBar } from "../../components/CurvedTabBar";
import { queryClient } from "../../lib/queryClient";
import { fetchProfile, prefetchAvatarImage, loadCachedRoles, clearCachedRoles, hasNonProfileRole } from "../../lib/fetchProfile";

const TITLE_MAP: Record<string, string> = {
  "/Shop": "POINT SHOP",
  "/Scan": "SCANNER",
  "/Profile": "PROFILE",

};


export default function Layout() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const isProfileScreen = pathname === "/Profile";
  const title = TITLE_MAP[pathname] || null;

  useEffect(() => {
    loadCachedRoles().then(() => {
      if (!hasNonProfileRole()) {
        queryClient.prefetchQuery({
          queryKey: ["profile"],
          queryFn: fetchProfile,
          staleTime: 5 * 60 * 1000,
        }).then(() => {
          const profile = queryClient.getQueryData<any>(["profile"]);
          if (profile?.avatarUrl) {
            prefetchAvatarImage(profile.avatarUrl);
          }
        }).catch(() => {});
      }
    });
  }, []);

  const handleProfilePress = () => {
    router.push("/Profile");
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            await SecureStore.deleteItemAsync("jwt");
            await SecureStore.deleteItemAsync("isGuest");
            await SecureStore.deleteItemAsync("userRoles");
            clearCachedRoles();
            queryClient.clear();
            router.replace("/AuthScreen");
          },
        },
      ]
    );
  };

  return (
      <View style={styles.container}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarShowLabel: false,
          }}
          tabBar={(props) => <CurvedTabBar {...props} />}
        >
          <Tabs.Screen name="Home" />
          <Tabs.Screen name="Shop" />
          <Tabs.Screen name="Scan" />
          <Tabs.Screen name="Event" />
          <Tabs.Screen name="Duels" />
          {/* The custom tab bar omits Profile. Router 58 redirects away from hidden routes. */}
          <Tabs.Screen name="Profile" />
        </Tabs>

        {/* Header */}
        {pathname !== "/Home" && pathname !== "/Event" && (
          <View style={[styles.headerRow, { top: insets.top, right: 10 + insets.right }]}>
            {title ? (
              <View style={{ marginTop: -6 }}>
                <Text style={styles.headerTitle}>{title}</Text>
              </View>
            ) : (
              <View />
            )}
            {isProfileScreen ? (
              <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                <LogoutButtonSvg width={70} height={28} />
                <Text style={styles.logoutLabel}>LOGOUT</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                accessibilityLabel="Profile"
                onPress={handleProfilePress}
              >
                <ProfileSvg color="#fff" width={45} height={45} />
              </TouchableOpacity>
            )}
          </View>
        )}

      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  headerRow: {
    position: 'absolute',
    left: 20,
    right: 10,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 25,
    color: "#4d4c4cff"
  },
  logoutButton: {
    marginRight: -7,
    alignItems: 'center',
  },
  logoutLabel: {
    color: '#FFFFFF',
    fontFamily: 'Tsukimi-Rounded-Bold',
    fontSize: 9,
    textAlign: 'center',
    width: 70,
    marginTop: 2,
  },
});
