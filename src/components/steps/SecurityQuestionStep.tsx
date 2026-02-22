import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';
import { HelpCircle, CheckCircle2 } from 'lucide-react-native';
import { useAlarm } from '../../context/AlarmContext';

type Props = {
    onSuccess: () => void;
};

export const SecurityQuestionStep: React.FC<Props> = ({ onSuccess }) => {
    const { securityQuestion, securityAnswer } = useAlarm();
    const [answer, setAnswer] = useState('');
    const [error, setError] = useState('');
    const [shake, setShake] = useState(false);

    const verify = () => {
        if (answer.trim().toLowerCase() === securityAnswer.trim().toLowerCase()) {
            onSuccess();
        } else {
            setError('Wrong answer! Try again.');
            setShake(true);
            setTimeout(() => setShake(false), 600);
            setAnswer('');
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.iconWrapper}>
                <HelpCircle color="#ff6b35" size={52} strokeWidth={1.5} />
            </View>

            <Text style={styles.stepTag}>STEP 1 OF 4</Text>
            <Text style={styles.title}>Security Question</Text>
            <Text style={styles.subtitle}>
                Answer your security question to proceed
            </Text>

            <View style={styles.questionBox}>
                <Text style={styles.questionText}>
                    {securityQuestion || "What is your pet's name?"}
                </Text>
            </View>

            <TextInput
                style={[styles.input, shake && styles.shake, error ? styles.inputError : null]}
                placeholder="Your answer..."
                placeholderTextColor="#555"
                value={answer}
                onChangeText={(t) => {
                    setAnswer(t);
                    setError('');
                }}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={verify}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
                style={[styles.btn, !answer && styles.btnDisabled]}
                onPress={verify}
                disabled={!answer}
                activeOpacity={0.8}
            >
                <CheckCircle2 color="#fff" size={20} style={{ marginRight: 8 }} />
                <Text style={styles.btnText}>Verify Answer</Text>
            </TouchableOpacity>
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
        backgroundColor: 'rgba(255,107,53,0.12)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,107,53,0.3)',
    },
    stepTag: {
        fontSize: 11,
        fontFamily: 'monospace',
        color: '#ff6b35',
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
        lineHeight: 20,
    },
    questionBox: {
        backgroundColor: 'rgba(255,107,53,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255,107,53,0.25)',
        borderRadius: 14,
        padding: 16,
        width: '100%',
        marginBottom: 18,
    },
    questionText: {
        color: '#fff',
        fontSize: 16,
        textAlign: 'center',
        fontStyle: 'italic',
        lineHeight: 24,
    },
    input: {
        width: '100%',
        height: 54,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        borderRadius: 14,
        paddingHorizontal: 18,
        color: '#fff',
        fontSize: 16,
        marginBottom: 10,
    },
    inputError: {
        borderColor: '#ff4040',
    },
    shake: {
        transform: [{ translateX: 10 }],
    },
    errorText: {
        color: '#ff4040',
        fontSize: 13,
        marginBottom: 16,
    },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ff6b35',
        paddingVertical: 16,
        paddingHorizontal: 40,
        borderRadius: 14,
        marginTop: 8,
        shadowColor: '#ff6b35',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    btnDisabled: {
        backgroundColor: '#333',
        shadowOpacity: 0,
        elevation: 0,
    },
    btnText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 16,
    },
});
