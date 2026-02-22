import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from 'react';
import { Audio, InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AlarmTime = {
  hour: number;
  minute: number;
  label: string;
  enabled: boolean;
  id: string;
  notificationId?: string | null;
};

type AlarmContextType = {
  alarms: AlarmTime[];
  addAlarm: (alarm: AlarmTime) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  toggleAlarm: (id: string) => Promise<void>;
  isAlarmActive: boolean;
  startAlarm: () => void;
  stopAlarm: () => void;
  audioUri: string | null;
  setAudioUri: (uri: string | null) => void;
  securityQuestion: string;
  securityAnswer: string;
  setSecurityQuestion: (q: string) => void;
  setSecurityAnswer: (a: string) => void;
  savedPin: string;
  setSavedPin: (p: string) => void;
  savedPattern: number[];
  setSavedPattern: (p: number[]) => void;
};

const AlarmContext = createContext<AlarmContextType | undefined>(undefined);

const STORAGE_KEYS = {
  AUDIO_URI: '@gravealarm_audio_uri',
  SECURITY_Q: '@gravealarm_security_question',
  SECURITY_A: '@gravealarm_security_answer',
  PIN: '@gravealarm_pin',
  PATTERN: '@gravealarm_pattern',
  ALARMS: '@gravealarm_alarms',
};

// Bundled fallback alarm sound
const BUNDLED_ALARM = require('../../assets/default_alarm.wav');

export const AlarmProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [audioUri, setAudioUriState] = useState<string | null>(null);
  const [securityQuestion, setSecurityQuestionState] = useState(
    "What is your pet's name?"
  );
  const [securityAnswer, setSecurityAnswerState] = useState('');
  const [savedPin, setSavedPinState] = useState('1234');
  const [savedPattern, setSavedPatternState] = useState<number[]>([0, 1, 2, 5, 8]);
  const [alarms, setAlarms] = useState<AlarmTime[]>([]);

  const soundRef = useRef<Audio.Sound | null>(null);
  const volumeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const alarmCheckRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const immediateNotifRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs so callbacks always see the latest values (no stale closures)
  const isAlarmActiveRef = useRef(false);
  const audioUriRef = useRef<string | null>(null);
  const alarmsRef = useRef<AlarmTime[]>([]);

  // Keep refs in sync with state
  useEffect(() => {
    isAlarmActiveRef.current = isAlarmActive;
  }, [isAlarmActive]);

  useEffect(() => {
    audioUriRef.current = audioUri;
  }, [audioUri]);

  useEffect(() => {
    alarmsRef.current = alarms;
  }, [alarms]);

  // Load settings on mount, start alarm checker
  useEffect(() => {
    (async () => {
      await createAndroidChannel();
      loadSettings();
      startAlarmChecker();
    })();
    return () => {
      stopAlarmChecker();
      cleanupSound();
    };
  }, []);

  // Ensure foreground notifications present with sound/alert
  useEffect(() => {
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
    } catch (e) {
      console.log('[AlarmContext] setNotificationHandler failed:', e);
    }
  }, []);

  // Listen for notifications when app is foregrounded or when user responds
  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      // When a scheduled notification is received while app is foregrounded,
      // start the full alarm behavior (looping sound + modal)
      triggerAlarm();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(() => {
      // If user taps the notification, ensure alarm UI/sound starts
      triggerAlarm();
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  const startAlarmChecker = () => {
    stopAlarmChecker();
    alarmCheckRef.current = setInterval(() => {
      checkAlarmTrigger();
    }, 2000); // Check every 2 seconds
  };

  const stopAlarmChecker = () => {
    if (alarmCheckRef.current) {
      clearInterval(alarmCheckRef.current);
      alarmCheckRef.current = null;
    }
  };

  // Restart checker whenever alarms list changes
  useEffect(() => {
    startAlarmChecker();
    return stopAlarmChecker;
  }, [alarms]);

  const checkAlarmTrigger = () => {
    if (isAlarmActiveRef.current) return;
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();

    for (const alarm of alarmsRef.current) {
      if (alarm.enabled && alarm.hour === h && alarm.minute === m) {
        console.log('[AlarmContext] Alarm triggered:', alarm.label);
        triggerAlarm();
        break;
      }
    }
  };

  const loadSettings = async () => {
    try {
      const [uri, q, a, pin, pattern, savedAlarms] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.AUDIO_URI),
        AsyncStorage.getItem(STORAGE_KEYS.SECURITY_Q),
        AsyncStorage.getItem(STORAGE_KEYS.SECURITY_A),
        AsyncStorage.getItem(STORAGE_KEYS.PIN),
        AsyncStorage.getItem(STORAGE_KEYS.PATTERN),
        AsyncStorage.getItem(STORAGE_KEYS.ALARMS),
      ]);

      if (uri) { setAudioUriState(uri); audioUriRef.current = uri; }
      if (q) setSecurityQuestionState(q);
      if (a) setSecurityAnswerState(a);
      if (pin) setSavedPinState(pin);
      if (pattern) setSavedPatternState(JSON.parse(pattern));
      if (savedAlarms) {
        const parsed = JSON.parse(savedAlarms);
        setAlarms(parsed);
        alarmsRef.current = parsed;
        // Ensure any enabled alarms are scheduled (in case channel was recreated)
        for (const a of parsed) {
          if (a.enabled && !a.notificationId) {
            const nid = await scheduleNotificationForAlarm(a);
            a.notificationId = nid;
          }
        }
        await AsyncStorage.setItem(STORAGE_KEYS.ALARMS, JSON.stringify(parsed));
      }
    } catch (e) {
      console.log('[AlarmContext] Error loading settings:', e);
    }
  };

  const createAndroidChannel = async () => {
    try {
      // Request permissions (iOS / Android behavior)
      try {
        await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: true },
        });
      } catch (_) {}

      if (Notifications.setNotificationChannelAsync) {
        // Use bundled sound resource name (alarm_sound) we copy via config plugin
        await Notifications.setNotificationChannelAsync('alarm-channel', {
          name: 'Alarm Channel',
          importance: AndroidImportance.MAX,
          sound: 'alarm_sound',
          vibrationPattern: [0, 250, 250, 250],
          bypassDnd: true,
        });
      }
    } catch (e) {
      console.log('[AlarmContext] Channel create failed:', e);
    }
  };

  const scheduleNotificationForAlarm = async (alarm: AlarmTime) => {
    try {
      const trigger: any = { hour: alarm.hour, minute: alarm.minute, repeats: true };
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Alarm',
          body: alarm.label || 'Alarm triggered',
          sound: 'alarm_sound',
          data: { alarmId: alarm.id },
          android: {
            channelId: 'alarm-channel',
            sticky: true,
            priority: 'max' as any,
            vibrate: [0, 250, 250, 250],
            // Attempt to request a full-screen intent on Android so the alarm UI can surface
            // when the notification fires. Note: this depends on platform support.
            fullScreenAction: { id: 'default' } as any,
          },
        },
        trigger,
      });
      return id;
    } catch (e) {
      console.log('[AlarmContext] scheduleNotification failed:', e);
      return null;
    }
  };

  const cancelScheduledNotification = async (notificationId?: string | null) => {
    if (!notificationId) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (e) {
      console.log('[AlarmContext] cancelScheduledNotification failed:', e);
    }
  };

  const cleanupSound = async () => {
    // Stop volume forcing interval
    if (volumeIntervalRef.current) {
      clearInterval(volumeIntervalRef.current);
      volumeIntervalRef.current = null;
    }
    // Stop immediate notification interval
    if (immediateNotifRef.current) {
      clearInterval(immediateNotifRef.current);
      immediateNotifRef.current = null;
    }
    // Unload sound
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
      } catch (_) { }
      try {
        await soundRef.current.unloadAsync();
      } catch (_) { }
      soundRef.current = null;
    }
  };

  // Core alarm trigger — used by both scheduler and test button
  const triggerAlarm = async () => {
    // Guard: don't start if already active
    if (isAlarmActiveRef.current) {
      console.log('[AlarmContext] Already active, skipping.');
      return;
    }
    isAlarmActiveRef.current = true;
    setIsAlarmActive(true);
    console.log('[AlarmContext] Starting alarm sound...');

    try {
      // Set audio mode to play over silent switch & in background
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
    } catch (e) {
      console.log('[AlarmContext] setAudioMode error (non-fatal):', e);
    }

    // JS fallback: Try to load and play audio
    let soundLoaded = false;

    // Attempt 1: Custom URI set by user
    const uri = audioUriRef.current;
    if (uri) {
      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri },
          { isLooping: true, volume: 1.0, shouldPlay: true }
        );
        soundRef.current = sound;
        soundLoaded = true;
        console.log('[AlarmContext] Playing custom audio:', uri);
      } catch (e) {
        console.log('[AlarmContext] Custom audio failed, trying bundled:', e);
      }
    }

    // Attempt 2: Bundled WAV fallback
    if (!soundLoaded) {
      try {
        const { sound } = await Audio.Sound.createAsync(
          BUNDLED_ALARM,
          { isLooping: true, volume: 1.0, shouldPlay: true }
        );
        soundRef.current = sound;
        soundLoaded = true;
        console.log('[AlarmContext] Playing bundled alarm WAV.');
      } catch (e) {
        console.log('[AlarmContext] Bundled audio also failed:', e);
      }
    }

    if (!soundLoaded) {
      console.log('[AlarmContext] No audio could be loaded. Alarm UI will still show.');
      try {
        // present a foreground notification immediately using the alarm sound
        await Notifications.presentNotificationAsync({
          title: 'Alarm',
          body: 'Alarm triggered',
          sound: 'alarm_sound',
          data: { autoFallback: true },
          android: { channelId: 'alarm-channel', sticky: true, priority: 'max' as any },
        } as any);
      } catch (_) { }
    }

    // Present repeated immediate notifications while alarm active to increase chance of ringing
    try {
      if (!immediateNotifRef.current) {
        immediateNotifRef.current = setInterval(() => {
          try {
            Notifications.presentNotificationAsync({
              title: 'Alarm',
              body: 'Alarm is active — open app to stop',
              sound: 'alarm_sound',
              data: { repeating: true },
              android: { channelId: 'alarm-channel', sticky: true, priority: 'max' as any },
            } as any);
          } catch (_) {}
        }, 3500);
      }
    } catch (_) {}

    // Volume enforcer: fight volume-down button presses
    // Note: this only affects the JS Audio.Sound instance. System volume cannot be forced in managed apps.
    volumeIntervalRef.current = setInterval(async () => {
      try {
        if (soundRef.current) {
          const status = await soundRef.current.getStatusAsync();
          if (status.isLoaded) {
            if (status.volume < 1.0) await soundRef.current.setVolumeAsync(1.0);
            if (!status.isPlaying) await soundRef.current.playAsync();
          }
        }
      } catch (_) { }
    }, 300);
  };

  // Public API: startAlarm called by Test button
  const startAlarm = useCallback(() => {
    triggerAlarm();
  }, []);

  // Public API: stopAlarm called after all 5 verification steps
  const stopAlarm = useCallback(async () => {
    console.log('[AlarmContext] Stopping alarm.');
    await cleanupSound();
    isAlarmActiveRef.current = false;
    setIsAlarmActive(false);
  }, []);

  const setAudioUri = async (uri: string | null) => {
    setAudioUriState(uri);
    audioUriRef.current = uri;
    if (uri) await AsyncStorage.setItem(STORAGE_KEYS.AUDIO_URI, uri);
    else await AsyncStorage.removeItem(STORAGE_KEYS.AUDIO_URI);
  };

  const setSecurityQuestion = async (q: string) => {
    setSecurityQuestionState(q);
    await AsyncStorage.setItem(STORAGE_KEYS.SECURITY_Q, q);
  };

  const setSecurityAnswer = async (a: string) => {
    setSecurityAnswerState(a);
    await AsyncStorage.setItem(STORAGE_KEYS.SECURITY_A, a);
  };

  const setSavedPin = async (p: string) => {
    setSavedPinState(p);
    await AsyncStorage.setItem(STORAGE_KEYS.PIN, p);
  };

  const setSavedPattern = async (p: number[]) => {
    setSavedPatternState(p);
    await AsyncStorage.setItem(STORAGE_KEYS.PATTERN, JSON.stringify(p));
  };

  const addAlarm = async (alarm: AlarmTime) => {
    // Schedule notification if enabled
    if (alarm.enabled) {
      const nid = await scheduleNotificationForAlarm(alarm);
      alarm.notificationId = nid;
    }
    const updated = [...alarms, alarm];
    setAlarms(updated);
    alarmsRef.current = updated;
    AsyncStorage.setItem(STORAGE_KEYS.ALARMS, JSON.stringify(updated));
  };

  const removeAlarm = async (id: string) => {
    const found = alarms.find((a) => a.id === id);
    if (found) await cancelScheduledNotification(found.notificationId);
    const updated = alarms.filter((a) => a.id !== id);
    setAlarms(updated);
    alarmsRef.current = updated;
    AsyncStorage.setItem(STORAGE_KEYS.ALARMS, JSON.stringify(updated));
  };

  const toggleAlarm = async (id: string) => {
    const updated = await Promise.all(
      alarms.map(async (a) => {
        if (a.id !== id) return a;
        const next = { ...a, enabled: !a.enabled };
        if (next.enabled) {
          // schedule
          const nid = await scheduleNotificationForAlarm(next);
          next.notificationId = nid;
        } else {
          // cancel
          await cancelScheduledNotification(next.notificationId);
          next.notificationId = null;
        }
        return next;
      })
    );
    setAlarms(updated as AlarmTime[]);
    alarmsRef.current = updated as AlarmTime[];
    AsyncStorage.setItem(STORAGE_KEYS.ALARMS, JSON.stringify(updated));
  };

  return (
    <AlarmContext.Provider
      value={{
        alarms,
        addAlarm,
        removeAlarm,
        toggleAlarm,
        isAlarmActive,
        startAlarm,
        stopAlarm,
        audioUri,
        setAudioUri,
        securityQuestion,
        securityAnswer,
        setSecurityQuestion,
        setSecurityAnswer,
        savedPin,
        setSavedPin,
        savedPattern,
        setSavedPattern,
      }}
    >
      {children}
    </AlarmContext.Provider>
  );
};

export const useAlarm = (): AlarmContextType => {
  const ctx = useContext(AlarmContext);
  if (!ctx) throw new Error('useAlarm must be used inside AlarmProvider');
  return ctx;
};
