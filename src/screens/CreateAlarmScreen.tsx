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
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Alarm</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#0D0D1A',
  },
  container: {
    flex: 1,
    backgroundColor: '#0D0D1A',
  },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1A1A2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: '#7C7C9A',
    fontSize: 18,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  timePreview: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  timePreviewText: {
    fontSize: 56,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
  },
  timePreviewHint: {
    fontSize: 13,
    color: '#7C7C9A',
    marginTop: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pickerContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  picker: {
    width: '100%',
  },
  androidPickerButton: {
    backgroundColor: '#1A1A2E',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 24,
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  androidPickerButtonText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  androidPickerSubtext: {
    fontSize: 13,
    color: '#7C7C9A',
    marginTop: 4,
  },
  labelSection: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 13,
    color: '#7C7C9A',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  labelInput: {
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  aiNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 24,
    marginBottom: 32,
    backgroundColor: '#1A1A2E',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  aiNoteIcon: {
    fontSize: 18,
    marginRight: 10,
    marginTop: 1,
  },
  aiNoteText: {
    flex: 1,
    fontSize: 13,
    color: '#7C7C9A',
    lineHeight: 20,
  },
  aiNoteHighlight: {
    color: '#6C63FF',
    fontWeight: '600',
  },
  saveButton: {
    marginHorizontal: 24,
    backgroundColor: '#6C63FF',
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
