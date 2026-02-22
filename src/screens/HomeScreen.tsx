import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Switch,
    Animated,
    Modal,
    Platform,
} from 'react-native';
import { Bell, BellOff, Plus, Trash2, Clock, Settings, Zap } from 'lucide-react-native';
import { useAlarm, AlarmTime } from '../context/AlarmContext';
import { VerificationModal } from '../components/VerificationModal';

type Props = {
    onNavigateSettings: () => void;
};

export const HomeScreen: React.FC<Props> = ({ onNavigateSettings }) => {
    const { alarms, addAlarm, removeAlarm, toggleAlarm, isAlarmActive, startAlarm } = useAlarm();
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedHour, setSelectedHour] = useState(7);
    const [selectedMinute, setSelectedMinute] = useState(0);
    const [alarmLabel, setAlarmLabel] = useState('');

    const pulseAnim = useRef(new Animated.Value(1)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isAlarmActive) {
            // Urgent pulsing when alarm is active
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.06, duration: 300, useNativeDriver: false }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 300, useNativeDriver: false }),
                ])
            ).start();
            Animated.loop(
                Animated.sequence([
                    Animated.timing(glowAnim, { toValue: 1, duration: 500, useNativeDriver: false }),
                    Animated.timing(glowAnim, { toValue: 0, duration: 500, useNativeDriver: false }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
            glowAnim.setValue(0);
        }
    }, [isAlarmActive]);

    const handleAddAlarm = () => {
        const newAlarm: AlarmTime = {
            id: Date.now().toString(),
            hour: selectedHour,
            minute: selectedMinute,
            label: alarmLabel || `Alarm ${alarms.length + 1}`,
            enabled: true,
        };
        addAlarm(newAlarm);
        setShowAddModal(false);
        setAlarmLabel('');
    };

    const formatTime = (hour: number, minute: number) => {
        const h = hour % 12 || 12;
        const m = minute.toString().padStart(2, '0');
        const ampm = hour < 12 ? 'AM' : 'PM';
        return { time: `${h}:${m}`, period: ampm };
    };

    const glowColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(255,64,64,0.0)', 'rgba(255,64,64,0.25)'],
    });

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>⚡ ANTI GRAVITY</Text>
                    <Text style={styles.headerSubtitle}>Unstoppable Alarm</Text>
                </View>
                <TouchableOpacity style={styles.settingsBtn} onPress={onNavigateSettings}>
                    <Settings color="#888" size={24} />
                </TouchableOpacity>
            </View>

            {/* Active Alarm Banner */}
            {isAlarmActive && (
                <Animated.View
                    style={[
                        styles.activeBanner,
                        { backgroundColor: glowColor, transform: [{ scale: pulseAnim }] },
                    ]}
                >
                    <Bell color="#ff4040" size={22} />
                    <Text style={styles.activeBannerText}>ALARM RINGING!</Text>
                    <Text style={styles.activeBannerSub}>Complete all 5 steps to stop</Text>
                </Animated.View>
            )}

            {/* Clock Display */}
            <View style={styles.clockCard}>
                <View style={styles.clockInner}>
                    <Clock color="#6366f1" size={32} style={{ marginBottom: 10 }} />
                    <Text style={styles.clockText}>{getCurrentTime()}</Text>
                    <Text style={styles.clockDate}>{getCurrentDate()}</Text>
                </View>
            </View>

            {/* Test Alarm Button */}
            <TouchableOpacity
                style={[styles.testBtn, isAlarmActive && styles.testBtnActive]}
                onPress={startAlarm}
                disabled={isAlarmActive}
                activeOpacity={0.8}
            >
                <Zap color="#fff" size={20} style={{ marginRight: 8 }} />
                <Text style={styles.testBtnText}>
                    {isAlarmActive ? '🔔 ALARM RINGING…' : 'TEST ALARM NOW'}
                </Text>
            </TouchableOpacity>

            {/* Alarms List */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Scheduled Alarms</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
                    <Plus color="#6366f1" size={20} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.alarmList} showsVerticalScrollIndicator={false}>
                {alarms.length === 0 ? (
                    <View style={styles.emptyState}>
                        <BellOff color="#333" size={48} />
                        <Text style={styles.emptyText}>No alarms set</Text>
                        <Text style={styles.emptySubtext}>Tap + to add your first alarm</Text>
                    </View>
                ) : (
                    alarms.map((alarm) => {
                        const { time, period } = formatTime(alarm.hour, alarm.minute);
                        return (
                            <View key={alarm.id} style={[styles.alarmCard, !alarm.enabled && styles.alarmCardDisabled]}>
                                <TouchableOpacity onPress={() => removeAlarm(alarm.id)} style={styles.deleteBtn}>
                                    <Trash2 color="#ff4040" size={18} />
                                </TouchableOpacity>
                                <View style={styles.alarmTimeRow}>
                                    <Text style={[styles.alarmTime, !alarm.enabled && styles.alarmTimeDisabled]}>
                                        {time}
                                    </Text>
                                    <Text style={styles.alarmPeriod}>{period}</Text>
                                </View>
                                <Text style={[styles.alarmLabel, !alarm.enabled && styles.alarmLabelDisabled]}>
                                    {alarm.label}
                                </Text>
                                <Switch
                                    value={alarm.enabled}
                                    onValueChange={() => toggleAlarm(alarm.id)}
                                    thumbColor={alarm.enabled ? '#6366f1' : '#444'}
                                    trackColor={{ false: '#222', true: 'rgba(99,102,241,0.3)' }}
                                />
                            </View>
                        );
                    })
                )}
            </ScrollView>

            {/* Add Alarm Modal */}
            <Modal visible={showAddModal} transparent animationType="slide">
                <View style={styles.addModalOverlay}>
                    <View style={styles.addModalCard}>
                        <Text style={styles.addModalTitle}>Set New Alarm</Text>

                        {/* Hour / Minute Pickers */}
                        <View style={styles.timePickers}>
                            <View style={styles.pickerCol}>
                                <Text style={styles.pickerLabel}>Hour</Text>
                                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                                    {Array.from({ length: 24 }, (_, i) => (
                                        <TouchableOpacity
                                            key={i}
                                            style={[styles.pickerItem, selectedHour === i && styles.pickerItemActive]}
                                            onPress={() => setSelectedHour(i)}
                                        >
                                            <Text style={[styles.pickerItemText, selectedHour === i && styles.pickerItemTextActive]}>
                                                {i.toString().padStart(2, '0')}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>

                            <Text style={styles.timeSep}>:</Text>

                            <View style={styles.pickerCol}>
                                <Text style={styles.pickerLabel}>Minute</Text>
                                <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                                    {Array.from({ length: 60 }, (_, i) => (
                                        <TouchableOpacity
                                            key={i}
                                            style={[styles.pickerItem, selectedMinute === i && styles.pickerItemActive]}
                                            onPress={() => setSelectedMinute(i)}
                                        >
                                            <Text style={[styles.pickerItemText, selectedMinute === i && styles.pickerItemTextActive]}>
                                                {i.toString().padStart(2, '0')}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        </View>

                        <View style={styles.addModalBtns}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddModal(false)}>
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.confirmBtn} onPress={handleAddAlarm}>
                                <Text style={styles.confirmBtnText}>Add Alarm</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* The 5-step Verification Modal (undismissable) */}
            <VerificationModal visible={isAlarmActive} />
        </View>
    );
};

const getCurrentTime = () => {
    const now = new Date();
    const h = now.getHours() % 12 || 12;
    const m = now.getMinutes().toString().padStart(2, '0');
    const ampm = now.getHours() < 12 ? ' AM' : ' PM';
    return `${h}:${m}${ampm}`;
};

const getCurrentDate = () => {
    return new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
    });
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#06060e',
        paddingTop: 56,
        paddingHorizontal: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#ffffff',
        letterSpacing: 1,
    },
    headerSubtitle: {
        fontSize: 13,
        color: '#555',
        marginTop: 2,
    },
    settingsBtn: {
        padding: 8,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
    },
    activeBanner: {
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: '#ff4040',
        padding: 16,
        marginBottom: 16,
        alignItems: 'center',
        gap: 6,
    },
    activeBannerText: {
        color: '#ff4040',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: 2,
    },
    activeBannerSub: {
        color: '#ff8080',
        fontSize: 13,
    },
    clockCard: {
        backgroundColor: 'rgba(99,102,241,0.06)',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.2)',
        padding: 24,
        alignItems: 'center',
        marginBottom: 16,
    },
    clockInner: {
        alignItems: 'center',
    },
    clockText: {
        fontSize: 56,
        fontWeight: '800',
        color: '#ffffff',
        letterSpacing: 2,
    },
    clockDate: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    testBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#6366f1',
        paddingVertical: 16,
        borderRadius: 16,
        marginBottom: 24,
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 10,
    },
    testBtnActive: {
        backgroundColor: '#ff4040',
        shadowColor: '#ff4040',
    },
    testBtnText: {
        color: '#fff',
        fontWeight: '900',
        fontSize: 15,
        letterSpacing: 1,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#ccc',
    },
    addBtn: {
        backgroundColor: 'rgba(99,102,241,0.15)',
        padding: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.3)',
    },
    alarmList: {
        flex: 1,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 60,
        gap: 12,
    },
    emptyText: {
        color: '#444',
        fontSize: 18,
        fontWeight: '600',
    },
    emptySubtext: {
        color: '#333',
        fontSize: 13,
    },
    alarmCard: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: 18,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    alarmCardDisabled: {
        opacity: 0.45,
    },
    deleteBtn: {
        padding: 6,
    },
    alarmTimeRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
        flex: 1,
    },
    alarmTime: {
        fontSize: 32,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: 1,
    },
    alarmTimeDisabled: {
        color: '#555',
    },
    alarmPeriod: {
        fontSize: 14,
        color: '#6366f1',
        fontWeight: '700',
    },
    alarmLabel: {
        fontSize: 13,
        color: '#666',
        flex: 1,
    },
    alarmLabelDisabled: {
        color: '#444',
    },
    addModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    addModalCard: {
        backgroundColor: '#111121',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 28,
        paddingBottom: 48,
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.2)',
    },
    addModalTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#fff',
        marginBottom: 24,
        textAlign: 'center',
    },
    timePickers: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 28,
        gap: 16,
    },
    pickerCol: {
        alignItems: 'center',
    },
    pickerLabel: {
        color: '#666',
        fontSize: 12,
        marginBottom: 8,
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    pickerScroll: {
        height: 150,
        width: 70,
    },
    pickerItem: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 10,
        alignItems: 'center',
    },
    pickerItemActive: {
        backgroundColor: 'rgba(99,102,241,0.25)',
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.5)',
    },
    pickerItemText: {
        color: '#555',
        fontSize: 22,
        fontWeight: '600',
    },
    pickerItemTextActive: {
        color: '#6366f1',
        fontWeight: '800',
    },
    timeSep: {
        fontSize: 36,
        fontWeight: '900',
        color: '#6366f1',
        marginTop: 24,
    },
    addModalBtns: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        alignItems: 'center',
    },
    cancelBtnText: {
        color: '#aaa',
        fontSize: 16,
        fontWeight: '600',
    },
    confirmBtn: {
        flex: 1,
        paddingVertical: 16,
        borderRadius: 14,
        backgroundColor: '#6366f1',
        alignItems: 'center',
        shadowColor: '#6366f1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 6,
    },
    confirmBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '800',
    },
});
