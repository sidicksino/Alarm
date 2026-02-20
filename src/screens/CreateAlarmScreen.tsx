/**
 * CreateAlarmScreen – lets the user pick an alarm time and save it.
 * Presented as a modal sheet from the bottom.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { createAlarm } from '../services/AlarmService';
import { formatTime, to12Hour } from '../utils/timeUtils';
import { CreateAlarmNavigationProp } from '../navigation/AppNavigator';

export default function CreateAlarmScreen() {
  const navigation = useNavigation<CreateAlarmNavigationProp>();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [label, setLabel] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showPicker, setShowPicker] = useState<boolean>(Platform.OS === 'ios');

  const handleDateChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (date) {
      setSelectedDate(date);
    }
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    setIsSaving(true);
    try {
      const timeStr = formatTime(selectedDate);
      await createAlarm(timeStr, label.trim() || 'Alarm');
      navigation.goBack();
    } catch (error) {
      console.error('[CreateAlarmScreen] Save error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <StatusBar barStyle="light-content" backgroundColor="#0D0D1A" />

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Alarm</Text>
            <View style={{ width: 44 }} />
          </View>

          {/* Time preview */}
          <View style={styles.timePreview}>
            <Text style={styles.timePreviewText}>{to12Hour(formatTime(selectedDate))}</Text>
            <Text style={styles.timePreviewHint}>Alarm will ring at this time</Text>
          </View>

          {/* Time Picker */}
          <View style={styles.pickerContainer}>
            {Platform.OS === 'android' && !showPicker && (
              <TouchableOpacity
                style={styles.androidPickerButton}
                onPress={() => setShowPicker(true)}
              >
                <Text style={styles.androidPickerButtonText}>
                  🕐  {to12Hour(formatTime(selectedDate))}
                </Text>
                <Text style={styles.androidPickerSubtext}>Tap to change time</Text>
              </TouchableOpacity>
            )}

            {showPicker && (
              <DateTimePicker
                value={selectedDate}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                themeVariant="dark"
                textColor="#FFFFFF"
                style={styles.picker}
              />
            )}
          </View>

          {/* Label input */}
          <View style={styles.labelSection}>
            <Text style={styles.sectionLabel}>Label</Text>
            <TextInput
              style={styles.labelInput}
              placeholder="e.g. Morning Wake-up"
              placeholderTextColor="#4A4A6A"
              value={label}
              onChangeText={setLabel}
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
              autoCorrect={false}
            />
          </View>

          {/* AI note */}
          <View style={styles.aiNote}>
            <Text style={styles.aiNoteIcon}>🤖</Text>
            <Text style={styles.aiNoteText}>
              This alarm will only stop when the AI detects your{' '}
              <Text style={styles.aiNoteHighlight}>bathroom</Text> via the camera.
            </Text>
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveButtonContainer, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#00D2FF', '#3A7BD5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Alarm</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#05050A',
  },
  container: {
    flex: 1,
    backgroundColor: '#05050A',
  },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 8,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111122',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  closeText: {
    color: '#7C7C9A',
    fontSize: 18,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  timePreview: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  timePreviewText: {
    fontSize: 64,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2.5,
  },
  timePreviewHint: {
    fontSize: 13,
    color: '#00D2FF',
    marginTop: 8,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    fontWeight: '700',
  },
  pickerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  picker: {
    width: '100%',
  },
  androidPickerButton: {
    backgroundColor: '#111122',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginHorizontal: 24,
    borderWidth: 1,
    borderColor: '#2A2A45',
    width: '85%',
  },
  androidPickerButtonText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  androidPickerSubtext: {
    fontSize: 13,
    color: '#00D2FF',
    marginTop: 8,
    fontWeight: '600',
  },
  labelSection: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 13,
    color: '#7C7C9A',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
    fontWeight: '700',
  },
  labelInput: {
    backgroundColor: '#111122',
    borderRadius: 16,
    padding: 18,
    fontSize: 17,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  aiNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 24,
    marginBottom: 40,
    backgroundColor: '#111122',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  aiNoteIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 1,
  },
  aiNoteText: {
    flex: 1,
    fontSize: 14,
    color: '#7C7C9A',
    lineHeight: 22,
  },
  aiNoteHighlight: {
    color: '#00D2FF',
    fontWeight: '700',
  },
  saveButtonContainer: {
    marginHorizontal: 24,
    borderRadius: 20,
    shadowColor: '#00D2FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  saveButton: {
    borderRadius: 20,
    paddingVertical: 20,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
