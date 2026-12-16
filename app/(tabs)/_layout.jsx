import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from "../../src/theme.js";
import { useTheme } from "../../src/providers/ThemeProvider.jsx";
// On wide screens the two tabs stay together in a centred group instead of sitting at the far edges.
const TAB_GROUP_MAX_WIDTH = 560;

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const sideInset = Math.max(0, (width - TAB_GROUP_MAX_WIDTH) / 2);
  const { colors } = useTheme();
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.highlight, tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.ink, borderTopWidth: 2, height: 64 + Math.max(bottom, 12), paddingTop: 8, paddingBottom: Math.max(bottom, 12), paddingHorizontal: sideInset },
    tabBarLabelStyle: { fontSize: 12, lineHeight: 16, flexShrink: 0, fontFamily: fonts.medium, marginTop: 3 }, sceneStyle: { backgroundColor: colors.background } }}>
    <Tabs.Screen name="index" options={{ title: 'Discover', tabBarIcon: ({ color, size }) => <Ionicons name="compass-outline" color={color} size={size} /> }} />
    <Tabs.Screen name="library" options={{ title: 'My library', tabBarIcon: ({ color, size }) => <Ionicons name="bookmarks-outline" color={color} size={size} /> }} />
  </Tabs>;
}
