import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, CheckCircle2, XCircle } from 'lucide-react-native';

type Props = {
    onSuccess: () => void;
};

export const BiometricStep: React.FC<Props> = ({ onSuccess }) => {
    const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
    const [errorMsg, setErrorMsg] = useState('');
    const [hasHardware, setHasHardware] = useState(true);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

    useEffect(() => {
        checkHardware();
        startPulse();
        return () => {
            pulseLoop.current?.stop();
        };
    }, []);

    const startPulse = () => {
        pulseLoop.current = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.15,
                    duration: 900,
                    useNativeDriver: false,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 900,
                    useNativeDriver: false,
                }),
            ])
        );
        pulseLoop.current.start();
    };

    const checkHardware = async () => {
        const hardware = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setHasHardware(hardware && enrolled);
    };

    const authenticate = async () => {
        setStatus('scanning');
        setErrorMsg('');

        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Place your finger on the scanner',
                disableDeviceFallback: false,
                cancelLabel: '',
                fallbackLabel: 'Use PIN',
            });

            if (result.success) {
                setStatus('success');
                pulseLoop.current?.stop();
                setTimeout(() => onSuccess(), 600);
            } else {
                if (result.error === 'user_cancel') {
                    setStatus('idle');
                } else {
                    setStatus('error');
                    setErrorMsg('Authentication failed. Try again.');
                    setTimeout(() => setStatus('idle'), 1500);
                }
            }
        } catch (e) {
            setStatus('error');
            setErrorMsg('Biometric unavailable.');
            setTimeout(() => setStatus('idle'), 1500);
        }
    };

    const getIconColor = () => {
        if (status === 'success') return '#22c55e';
        if (status === 'error') return '#ff4040';
        if (status === 'scanning') return '#facc15';
        return '#06b6d4';
    };

    return (
        <View style={styles.container}>
            <Text style={styles.stepTag}>STEP 3 OF 4</Text>
            <Text style={styles.title}>Fingerprint Scan</Text>
            <Text style={styles.subtitle}>
                {hasHardware
                    ? 'Place your registered finger on the scanner'
                    : 'No biometric hardware found'}
            </Text>

            <TouchableOpacity
                onPress={authenticate}
                disabled={status === 'scanning' || status === 'success' || !hasHardware}
                activeOpacity={0.8}
            >
                <Animated.View
                    style={[
                        styles.fingerprintRing,
                        {
                            transform: [{ scale: pulseAnim }],
                            borderColor:
                                status === 'success'
                                    ? '#22c55e'
                                    : status === 'error'
                                        ? '#ff4040'
                                        : status === 'scanning'
                                            ? '#facc15'
                                            : 'rgba(6,182,212,0.5)',
                            backgroundColor:
                                status === 'success'
                                    ? 'rgba(34,197,94,0.1)'
                                    : status === 'error'
                                        ? 'rgba(255,64,64,0.1)'
                                        : status === 'scanning'
                                            ? 'rgba(250,204,21,0.1)'
                                            : 'rgba(6,182,212,0.08)',
                        },
                    ]}
                >
                    <Fingerprint color={getIconColor()} size={72} strokeWidth={1.2} />
                </Animated.View>
            </TouchableOpacity>

            <Text style={styles.statusText}>
                {status === 'idle' && 'Tap to authenticate'}
                {status === 'scanning' && '⟳  Scanning...'}
                {status === 'success' && '✓  Verified!'}
                {status === 'error' && '✗  Failed'}
            </Text>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            {!hasHardware && (
                <TouchableOpacity
                    style={styles.skipBtn}
                    onPress={onSuccess}
                    activeOpacity={0.8}
                >
                    <Text style={styles.skipBtnText}>Skip (No Hardware)</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingHorizontal: 24,
        width: '100%',
    },
    stepTag: {
        fontSize: 11,
        fontFamily: 'monospace',
        color: '#06b6d4',
        letterSpacing: 3,
        marginBottom: 8,
        fontWeight: '700',
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: '#ffffff',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 20,
    },
    fingerprintRing: {
        width: 144,
        height: 144,
        borderRadius: 72,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 28,
    },
    statusText: {
        color: '#ccc',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 10,
        textAlign: 'center',
    },
    errorText: {
        color: '#ff4040',
        fontSize: 13,
        textAlign: 'center',
        marginTop: 6,
    },
    skipBtn: {
        marginTop: 20,
        paddingVertical: 12,
        paddingHorizontal: 28,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    skipBtnText: {
        color: '#aaa',
        fontSize: 14,
    },
});
