import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { colors } from '../theme/colors';
import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.ink,
    card: colors.panel,
    border: colors.hairline,
    text: colors.paper,
    primary: colors.amber,
  },
};

const ICONS = { Punch: '●', History: '≡', Settings: '⚙' };

export default function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.amber,
          tabBarInactiveTintColor: colors.mist,
          tabBarStyle: { backgroundColor: colors.panel, borderTopColor: colors.hairline },
          tabBarLabelStyle: { fontSize: 10, letterSpacing: 0.5, fontWeight: '600' },
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>{ICONS[route.name]}</Text>,
        })}
      >
        <Tab.Screen name="Punch" component={HomeScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
