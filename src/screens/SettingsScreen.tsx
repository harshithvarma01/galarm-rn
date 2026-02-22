import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Alert,
    ActivityIndicator,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Directory, Paths } from 'expo-file-system';
import {
    Settings,
    Music,
    HelpCircle,
    Lock,
    Grid3x3,
    ChevronLeft,
    Check,
    Upload,
} from 'lucide-react-native';
import { useAlarm } from '../context/AlarmContext';

type Props = {
    onBack: () => void;
};

const PREDEFINED_QUESTIONS = [
    "What is your pet's name?",
    'What city were you born in?',
    'What is your mother\'s maiden name?',
    'What was your first school?',
    'What is your favorite movie?',
    'What was your first car?',
];

const DEFAULT_PATTERNS: number[][] = [
    [0, 1, 2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
    [0, 1, 2, 3, 4, 5, 6, 7, 8],
];

export const SettingsScreen: React.FC<Props> = ({ onBack }) => {
    const {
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
    } = useAlarm();

    const [loadingAudio, setLoadingAudio] = useState(false);
    const [newAnswer, setNewAnswer] = useState(securityAnswer);
    const [newPin, setNewPin] = useState(savedPin);
    const [pinError, setPinError] = useState('');
    const [saved, setSaved] = useState<{ [key: string]: boolean }>({});

    const markSaved = (key: string) => {
        setSaved((prev) => ({ ...prev, [key]: true }));
        setTimeout(() => setSaved((prev) => ({ ...prev, [key]: false })), 2000);
    };

    const pickAudioFile = async () => {
        try {
            setLoadingAudio(true);
            const result = await DocumentPicker.getDocumentAsync({
                type: 'audio/*',
                copyToCacheDirectory: true,
            });

            if (result.canceled || !result.assets || result.assets.length === 0) {
                setLoadingAudio(false);
                return;
            }

            const asset = result.assets[0];
            const fileName = asset.name || `alarm_${Date.now()}.mp3`;

            // Use new expo-file-system SDK 54 API
            const destDir = new Directory(Paths.document, 'alarm_audio');
            if (!destDir.exists) {
                destDir.create();
            }

            const sourceFile = new File(asset.uri);
            const destFile = new File(destDir, fileName);
            sourceFile.copy(destFile);

            await setAudioUri(destFile.uri);
            markSaved('audio');
            Alert.alert('Success', `"${fileName}" set as alarm sound ✓`);
        } catch (e: any) {
            Alert.alert('Error', 'Could not import audio file: ' + e?.message);
        } finally {
            setLoadingAudio(false);
        }
    };

    const saveSecurityAnswer = async () => {
        if (!newAnswer.trim()) {
            Alert.alert('Error', 'Answer cannot be empty');
            return;
        }
        await setSecurityAnswer(newAnswer.trim());
        markSaved('secAnswer');
    };

    const savePin = async () => {
        if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
            setPinError('PIN must be exactly 4 digits');
            return;
        }
        setPinError('');
        await setSavedPin(newPin);
        markSaved('pin');
    };


    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                    <ChevronLeft color="#fff" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <Settings color="#6366f1" size={22} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
                {/* ─── AUDIO SECTION ─── */}
                <View style={styles.section}>
                    <View style={styles.sectionLabel}>
                        <Music color="#22c55e" size={18} />
                        <Text style={styles.sectionLabelText}>Alarm Sound</Text>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Custom .mp3 File</Text>
                        <Text style={styles.cardSubtitle}>
                            {audioUri ? `✓ ${audioUri.split('/').pop()}` : 'No custom sound selected (using default)'}
                        </Text>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.greenBtn, loadingAudio && styles.btnDisabled]}
                            onPress={pickAudioFile}
                            disabled={loadingAudio}
                        >
                            {loadingAudio ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <>
                                    <Upload color="#fff" size={18} style={{ marginRight: 8 }} />
                                    <Text style={styles.actionBtnText}>Import .mp3 File</Text>
                                </>
                            )}
                        </TouchableOpacity>
                        {saved.audio && <Text style={styles.savedTag}>✓ Saved!</Text>}
                    </View>
                </View>

                {/* ─── SECURITY QUESTION ─── */}
                <View style={styles.section}>
                    <View style={styles.sectionLabel}>
                        <HelpCircle color="#ff6b35" size={18} />
                        <Text style={styles.sectionLabelText}>Step 1 — Security Question</Text>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Select Question</Text>
                        {PREDEFINED_QUESTIONS.map((q) => (
                            <TouchableOpacity
                                key={q}
                                style={[styles.questionOption, securityQuestion === q && styles.questionOptionActive]}
                                onPress={() => setSecurityQuestion(q)}
                            >
                                {securityQuestion === q && <Check color="#ff6b35" size={16} style={{ marginRight: 6 }} />}
                                <Text style={[styles.questionOptionText, securityQuestion === q && styles.questionOptionTextActive]}>
                                    {q}
                                </Text>
                            </TouchableOpacity>
                        ))}

                        <Text style={[styles.cardTitle, { marginTop: 20 }]}>Your Answer</Text>
                        <TextInput
                            style={styles.input}
                            value={newAnswer}
                            onChangeText={setNewAnswer}
                            placeholder="Enter your answer..."
                            placeholderTextColor="#444"
                            autoCapitalize="none"
                        />
                        <TouchableOpacity style={[styles.actionBtn, styles.orangeBtn]} onPress={saveSecurityAnswer}>
                            <Text style={styles.actionBtnText}>Save Answer</Text>
                        </TouchableOpacity>
                        {saved.secAnswer && <Text style={styles.savedTag}>✓ Saved!</Text>}
                    </View>
                </View>

                {/* Pattern lock removed — now using PIN + biometrics + face */}

                {/* ─── PIN ─── */}
                <View style={styles.section}>
                    <View style={styles.sectionLabel}>
                        <Lock color="#3b82f6" size={18} />
                        <Text style={styles.sectionLabelText}>Step 3 — PIN</Text>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Set 4-Digit PIN</Text>
                        <TextInput
                            style={styles.input}
                            value={newPin}
                            onChangeText={(t) => {
                                setNewPin(t.replace(/[^0-9]/g, '').slice(0, 4));
                                setPinError('');
                            }}
                            placeholder="4-digit PIN"
                            placeholderTextColor="#444"
                            keyboardType="numeric"
                            maxLength={4}
                            secureTextEntry
                        />
                        {pinError ? <Text style={styles.errorText}>{pinError}</Text> : null}
                        <TouchableOpacity style={[styles.actionBtn, styles.blueBtn]} onPress={savePin}>
                            <Text style={styles.actionBtnText}>Save PIN</Text>
                        </TouchableOpacity>
                        {saved.pin && <Text style={styles.savedTag}>✓ PIN Saved!</Text>}
                    </View>
                </View>

                <View style={{ height: 60 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#06060e',
        paddingTop: 52,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    backBtn: {
        padding: 8,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: 0.5,
    },
    scroll: {
        flex: 1,
        paddingHorizontal: 16,
    },
    section: {
        marginBottom: 24,
    },
    sectionLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },
    sectionLabelText: {
        color: '#aaa',
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    card: {
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: 18,
    },
    cardTitle: {
        color: '#eee',
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 10,
    },
    cardSubtitle: {
        color: '#666',
        fontSize: 13,
        marginBottom: 14,
        lineHeight: 18,
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        marginTop: 12,
    },
    greenBtn: {
        backgroundColor: '#16a34a',
        shadowColor: '#22c55e',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    orangeBtn: {
        backgroundColor: '#c2440f',
        shadowColor: '#ff6b35',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    blueBtn: {
        backgroundColor: '#1d4ed8',
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    btnDisabled: {
        opacity: 0.5,
    },
    actionBtnText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 15,
    },
    savedTag: {
        color: '#22c55e',
        fontSize: 12,
        fontWeight: '700',
        marginTop: 10,
        textAlign: 'center',
    },
    input: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 13,
        color: '#fff',
        fontSize: 16,
    },
    errorText: {
        color: '#ff4040',
        fontSize: 13,
        marginTop: 6,
    },
    questionOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        marginBottom: 6,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    questionOptionActive: {
        backgroundColor: 'rgba(255,107,53,0.1)',
        borderColor: 'rgba(255,107,53,0.3)',
    },
    questionOptionText: {
        color: '#666',
        fontSize: 13,
        flex: 1,
    },
    questionOptionTextActive: {
        color: '#ff9970',
    },
    patternOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 14,
        marginBottom: 10,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
        gap: 16,
    },
    patternOptionActive: {
        backgroundColor: 'rgba(168,85,247,0.1)',
        borderColor: 'rgba(168,85,247,0.35)',
    },
    miniGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        width: 72,
        gap: 6,
    },
    miniDot: {
        width: 18,
        height: 18,
        borderRadius: 9,
        borderWidth: 1.5,
        borderColor: 'rgba(168,85,247,0.3)',
        backgroundColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    miniDotActive: {
        backgroundColor: '#a855f7',
        borderColor: '#a855f7',
    },
    miniDotNum: {
        color: '#fff',
        fontSize: 8,
        fontWeight: '800',
    },
    patternLabel: {
        color: '#888',
        fontSize: 13,
        flex: 1,
    },
});
