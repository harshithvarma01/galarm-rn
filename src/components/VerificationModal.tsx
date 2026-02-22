import React, { useState, useRef, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    ScrollView,
    Animated,
    Dimensions,
} from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { SecurityQuestionStep } from './steps/SecurityQuestionStep';
import { PatternLockStep } from './steps/PatternLockStep';
import { PinStep } from './steps/PinStep';
import { BiometricStep } from './steps/BiometricStep';
import { FaceStep } from './steps/FaceStep';
import { useAlarm } from '../context/AlarmContext';

const { width: SCREEN_W } = Dimensions.get('window');

type Props = {
    visible: boolean;
};

const STEP_COLORS = ['#ff6b35', '#3b82f6', '#06b6d4', '#ec4899'];

export const VerificationModal: React.FC<Props> = ({ visible }) => {
    useKeepAwake();

    const { stopAlarm } = useAlarm();
    const [currentStep, setCurrentStep] = useState(0);
    const progressAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;
    const pulseAlarm = useRef(new Animated.Value(1)).current;

    // Pulsing alarm border
    React.useEffect(() => {
        if (!visible) return;
        const p = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAlarm, { toValue: 1.03, duration: 400, useNativeDriver: false }),
                Animated.timing(pulseAlarm, { toValue: 1, duration: 400, useNativeDriver: false }),
            ])
        );
        p.start();
        return () => p.stop();
    }, [visible]);

    // Reset on open
    React.useEffect(() => {
        if (visible) {
            setCurrentStep(0);
            progressAnim.setValue(0);
        }
    }, [visible]);

    const advanceStep = () => {
        if (currentStep < 3) {
            // Slide old step out, advance
            Animated.timing(slideAnim, {
                toValue: -SCREEN_W,
                duration: 200,
                useNativeDriver: false,
            }).start(() => {
                setCurrentStep((prev) => prev + 1);
                slideAnim.setValue(SCREEN_W);
                Animated.timing(progressAnim, {
                    toValue: (currentStep + 1) / 4,
                    duration: 400,
                    useNativeDriver: false,
                }).start();
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: false,
                }).start();
            });
        } else {
            // All steps done — stop the alarm!
            Animated.timing(progressAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: false,
            }).start(() => {
                stopAlarm();
            });
        }
    };

    const progressWidth = progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
    });

    const renderStep = () => {
        switch (currentStep) {
            case 0:
                return <SecurityQuestionStep onSuccess={advanceStep} />;
            case 1:
                return <PinStep onSuccess={advanceStep} />;
            case 2:
                return <BiometricStep onSuccess={advanceStep} />;
            case 3:
                return <FaceStep onSuccess={advanceStep} />;
            default:
                return null;
        }
    };

    const stepColor = STEP_COLORS[currentStep] || '#ff6b35';

    return (
        <Modal
            visible={visible}
            animationType="slide"
            statusBarTranslucent
            onRequestClose={() => { }} // Prevents back button dismissal
        >
            <View style={styles.overlay}>
                {/* Animated alarm header */}
                <Animated.View
                    style={[
                        styles.alarmBanner,
                        { transform: [{ scale: pulseAlarm }], borderColor: stepColor },
                    ]}
                >
                    <Text style={[styles.alarmBannerText, { color: stepColor }]}>
                        ⚠️  ALARM ACTIVE — COMPLETE ALL STEPS TO STOP
                    </Text>
                </Animated.View>

                {/* Step Progress Indicator */}
                <View style={styles.stepsRow}>
                    {Array.from({ length: 4 }, (_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.stepDot,
                                {
                                    backgroundColor:
                                        i < currentStep
                                            ? STEP_COLORS[i]
                                            : i === currentStep
                                                ? stepColor
                                                : 'rgba(255,255,255,0.1)',
                                    borderColor:
                                        i <= currentStep ? STEP_COLORS[i] : 'rgba(255,255,255,0.2)',
                                    width: i === currentStep ? 32 : 12,
                                },
                            ]}
                        />
                    ))}
                </View>

                {/* Progress bar */}
                <View style={styles.progressBarBg}>
                    <Animated.View
                        style={[
                            styles.progressBarFill,
                            { width: progressWidth, backgroundColor: stepColor },
                        ]}
                    />
                </View>

                {/* Step Content */}
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <Animated.View
                        style={[
                            styles.stepContainer,
                            { transform: [{ translateX: slideAnim }] },
                        ]}
                    >
                        {renderStep()}
                    </Animated.View>
                </ScrollView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: '#06060e',
        paddingTop: 52,
    },
    alarmBanner: {
        marginHorizontal: 16,
        marginBottom: 18,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 14,
        borderWidth: 1.5,
        backgroundColor: 'rgba(255,255,255,0.04)',
        alignItems: 'center',
    },
    alarmBannerText: {
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.8,
        textAlign: 'center',
    },
    stepsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 12,
    },
    stepDot: {
        height: 12,
        borderRadius: 6,
        borderWidth: 1.5,
    },
    progressBarBg: {
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.08)',
        marginHorizontal: 16,
        borderRadius: 2,
        marginBottom: 28,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 40,
        alignItems: 'center',
    },
    stepContainer: {
        width: '100%',
        alignItems: 'center',
    },
});
