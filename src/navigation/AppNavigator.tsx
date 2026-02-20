/**
 * AppNavigator – Stack Navigator defining all app routes.
 *
 * Routes:
 *   Home          → alarm list
 *   CreateAlarm   → time picker + save
 *   AlarmRinging  → full-screen alarm with camera + AI detection
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';

import HomeScreen from '../screens/HomeScreen';
import CreateAlarmScreen from '../screens/CreateAlarmScreen';
import AlarmRingingScreen from '../screens/AlarmRingingScreen';

/** Route params map – used to type-check navigation throughout the app */
export type RootStackParamList = {
  Home: undefined;
  CreateAlarm: undefined;
  AlarmRinging: { alarmId?: string };
};

export type HomeScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Home'
>;
export type CreateAlarmNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'CreateAlarm'
>;
export type AlarmRingingNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'AlarmRinging'
>;

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Root navigation container wrapping the entire app.
 */
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen
          name="CreateAlarm"
          component={CreateAlarmScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="AlarmRinging"
          component={AlarmRingingScreen}
          options={{
            // Prevent the user from swiping back while alarm is ringing
            gestureEnabled: false,
            animation: 'fade',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
