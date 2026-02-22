import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Vibration,
    Animated,
} from 'react-native';
import { Delete, Lock, CheckCircle2 } from 'lucide-react-native';
import { useAlarm } from '../../context/AlarmContext';

type Props = {
    onSuccess: () => void;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'DEL'];

export const PinStep: React.FC<Props> = ({ onSuccess }) => {
    const { savedPin } = useAlarm();
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const shakeAnim = useRef(new Animated.Value(0)).current;

    const shakeError = () => {
        Vibration.vibrate([0, 60, 60, 60]);
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 12, duration: 60, useNativeDriver: false }),
            Animated.timing(shakeAnim, { toValue: -12, duration: 60, useNativeDriver: false }),
            Animated.timing(shakeAnim, { toValue: 12, duration: 60, useNativeDriver: false }),
            Animated.timing(shakeAnim, { toValue: -12, duration: 60, useNativeDriver: false }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: false }),
        ]).start();
    };

    const handleKey = (key: string) => {
        if (key === 'DEL') {
            setPin((prev) => prev.slice(0, -1));
            setError('');
            return;
        }
        if (key === '' || pin.length >= 4) return;

        const newPin = pin + key;
        setPin(newPin);

        if (newPin.length === 4) {
            if (newPin === savedPin) {
                setSuccess(true);
                setTimeout(() => onSuccess(), 600);
            } else {
                setError('Incorrect PIN. Try again.');
                shakeError();
                setTimeout(() => {
                    setPin('');
                    setError('');
                }, 900);
            }
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.iconWrapper}>
                <Lock color="#3b82f6" size={52} strokeWidth={1.5} />
            </View>

            <Text style={styles.stepTag}>STEP 2 OF 4</Text>
            <Text style={styles.title}>Enter PIN</Text>
            <Text style={styles.subtitle}>Enter your 4-digit security PIN</Text>

            {/* PIN dots */}
            <Animated.View
                style={[styles.pinDotsRow, { transform: [{ translateX: shakeAnim }] }]}
            >
                {Array.from({ length: 4 }, (_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.pinDot,
                            i < pin.length && styles.pinDotFilled,
                            success && styles.pinDotSuccess,
                            error && styles.pinDotError,
                        ]}
                    />
                ))}
            </Animated.View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {success ? <Text style={styles.successText}>✓ Correct!</Text> : null}

            {/* Keypad */}
            <View style={styles.keypad}>
                {KEYS.map((key, idx) => (
                    <TouchableOpacity
                        key={idx}
                        style={[
                            styles.key,
                            key === '' && styles.keyEmpty,
                            key === 'DEL' && styles.keyDel,
                        ]}
                        onPress={() => handleKey(key)}
                        disabled={key === ''}
                        activeOpacity={0.7}
                    >
                        {key === 'DEL' ? (
                            <Delete color="#aaa" size={22} />
                        ) : (
                            <Text style={[styles.keyText, key === '' && styles.keyTextEmpty]}>
                                {key}
                            </Text>
                        )}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingHorizontal: 24,
        width: '100%',
    },
    iconWrapper: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: 'rgba(59,130,246,0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(59,130,246,0.3)',
    },
    stepTag: {
        fontSize: 11,
        fontFamily: 'monospace',
        color: '#3b82f6',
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
        marginBottom: 24,
    },
    pinDotsRow: {
        flexDirection: 'row',
        gap: 18,
        marginBottom: 16,
    },
    pinDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: 'rgba(59,130,246,0.5)',
        backgroundColor: 'transparent',
    },
    pinDotFilled: {
        backgroundColor: '#3b82f6',
        borderColor: '#3b82f6',
        transform: [{ scale: 1.1 }],
    },
    pinDotSuccess: {
        backgroundColor: '#22c55e',
        borderColor: '#22c55e',
    },
    pinDotError: {
        backgroundColor: '#ff4040',
        borderColor: '#ff4040',
    },
    errorText: {
        color: '#ff4040',
        fontSize: 13,
        marginBottom: 12,
        textAlign: 'center',
    },
    successText: {
        color: '#22c55e',
        fontSize: 16,
        fontWeight: '800',
        marginBottom: 12,
    },
    keypad: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        width: 264,
        gap: 12,
        marginTop: 8,
    },
    key: {
        width: 76,
        height: 64,
        backgroundColor: 'rgba(59,130,246,0.1)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(59,130,246,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    keyDel: {
        backgroundColor: 'rgba(255,100,100,0.1)',
        borderColor: 'rgba(255,100,100,0.2)',
    },
    keyEmpty: {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
    },
    keyText: {
        color: '#ffffff',
        fontSize: 26,
        fontWeight: '700',
    },
    keyTextEmpty: {
        color: 'transparent',
    },
});
