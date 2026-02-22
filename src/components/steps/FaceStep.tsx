import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { ScanFace, CheckCircle2 } from 'lucide-react-native';

type Props = {
    onSuccess: () => void;
};

export const FaceStep: React.FC<Props> = ({ onSuccess }) => {
    const [status, setStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
    const [errorMsg, setErrorMsg] = useState('');
    const [hasFaceID, setHasFaceID] = useState(false);
    const scanLineAnim = useRef(new Animated.Value(0)).current;
    const scanLoop = useRef<Animated.CompositeAnimation | null>(null);

    useEffect(() => {
        checkFaceID();
        startScanAnimation();
        return () => scanLoop.current?.stop();
    }, []);

    const startScanAnimation = () => {
        scanLoop.current = Animated.loop(
            Animated.sequence([
                Animated.timing(scanLineAnim, {
                    toValue: 1,
                    duration: 1800,
                    useNativeDriver: false,
                }),
                Animated.timing(scanLineAnim, {
                    toValue: 0,
                    duration: 1800,
                    useNativeDriver: false,
                }),
            ])
        );
        scanLoop.current.start();
    };

    const checkFaceID = async () => {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        const hasFace = types.includes(
            LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
        );
        setHasFaceID(hasFace);
    };

    const authenticate = async () => {
        setStatus('scanning');
        setErrorMsg('');

        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Face recognition to stop alarm',
                disableDeviceFallback: false,
                cancelLabel: '',
                fallbackLabel: 'Use PIN',
            });

            if (result.success) {
                setStatus('success');
                scanLoop.current?.stop();
                setTimeout(() => onSuccess(), 600);
            } else {
                if (result.error === 'user_cancel') {
                    setStatus('idle');
                } else {
                    setStatus('error');
                    setErrorMsg('Face not recognized. Try again.');
                    setTimeout(() => setStatus('idle'), 1500);
                }
            }
        } catch (e) {
            setStatus('error');
            setErrorMsg('Face recognition unavailable.');
            setTimeout(() => setStatus('idle'), 1500);
        }
    };

    const scanLineY = scanLineAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 130],
    });

    const getFrameColor = () => {
        if (status === 'success') return '#22c55e';
        if (status === 'error') return '#ff4040';
        if (status === 'scanning') return '#ec4899';
        return 'rgba(236,72,153,0.5)';
    };

    return (
        <View style={styles.container}>
            <Text style={styles.stepTag}>STEP 4 OF 4</Text>
            <Text style={styles.title}>Face Recognition</Text>
            <Text style={styles.subtitle}>
                {hasFaceID
                    ? 'Look at your device to authenticate'
                    : 'Using biometric authentication'}
            </Text>

            <TouchableOpacity
                onPress={authenticate}
                disabled={status === 'scanning' || status === 'success'}
                activeOpacity={0.85}
            >
                <View style={[styles.faceFrame, { borderColor: getFrameColor() }]}>
                    {/* Corner marks */}
                    {['topLeft', 'topRight', 'bottomLeft', 'bottomRight'].map((corner) => (
                        <View
                            key={corner}
                            style={[
                                styles.corner,
                                styles[corner as keyof typeof styles] as any,
                                { borderColor: getFrameColor() },
                            ]}
                        />
                    ))}

                    <ScanFace
                        color={status === 'success' ? '#22c55e' : status === 'error' ? '#ff4040' : '#ec4899'}
                        size={72}
                        strokeWidth={1.2}
                    />

                    {/* Scan line */}
                    {status !== 'success' && (
                        <Animated.View
                            style={[
                                styles.scanLine,
                                {
                                    transform: [{ translateY: scanLineY }],
                                    backgroundColor:
                                        status === 'scanning' ? '#ec4899' : 'rgba(236,72,153,0.4)',
                                },
                            ]}
                        />
                    )}
                </View>
            </TouchableOpacity>

            <Text style={styles.statusText}>
                {status === 'idle' && 'Tap to scan face'}
                {status === 'scanning' && '⟳  Scanning face...'}
                {status === 'success' && '✓  Face Verified!'}
                {status === 'error' && '✗  Recognition Failed'}
            </Text>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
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
        color: '#ec4899',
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
    faceFrame: {
        width: 158,
        height: 158,
        borderRadius: 20,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 28,
        position: 'relative',
        overflow: 'hidden',
    },
    corner: {
        position: 'absolute',
        width: 22,
        height: 22,
        borderWidth: 3,
    },
    topLeft: {
        top: -1,
        left: -1,
        borderBottomWidth: 0,
        borderRightWidth: 0,
        borderTopLeftRadius: 8,
    },
    topRight: {
        top: -1,
        right: -1,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderTopRightRadius: 8,
    },
    bottomLeft: {
        bottom: -1,
        left: -1,
        borderTopWidth: 0,
        borderRightWidth: 0,
        borderBottomLeftRadius: 8,
    },
    bottomRight: {
        bottom: -1,
        right: -1,
        borderTopWidth: 0,
        borderLeftWidth: 0,
        borderBottomRightRadius: 8,
    },
    scanLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 2,
        opacity: 0.8,
        top: 0,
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
});
