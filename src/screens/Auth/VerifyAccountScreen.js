import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Keyboard, Animated, Dimensions, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import customAlert from '../../utils/customAlert';
import api from '../../services/api';

const { height } = Dimensions.get('window');

export default function VerifyAccountScreen({ route, navigation }) {
    const { email } = route.params || { email: '' };
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const inputRefs = useRef([]);
    const [loading, setLoading] = useState(false);
    const [resendLoading, setResendLoading] = useState(false);

    const slideAnim = useRef(new Animated.Value(height)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true })
        ]).start();
    }, []);

    const handleChange = (text, index) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);
        if (text && index < 5) inputRefs.current[index + 1].focus();
    };

    const handleKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1].focus();
        }
    };

    const handleVerify = async () => {
        const otpString = otp.join('');
        if (otpString.length !== 6) return customAlert('Lỗi', 'Vui lòng nhập đủ 6 số OTP');
        
        setLoading(true);
        try {
            await api.post('/verify-otp', { email, otp: otpString });
            setLoading(false);
            customAlert('Thành công', 'Xác minh thành công, bạn có thể đăng nhập!', [
                { text: 'OK', onPress: () => navigation.navigate('Login') }
            ]);
        } catch (e) {
            setLoading(false);
            customAlert('Lỗi', e.response?.data?.message || 'Mã OTP không hợp lệ');
        }
    };

    const handleResend = async () => {
        setResendLoading(true);
        try {
            await api.post('/resend-otp', { email });
            customAlert('Thành công', 'Đã gửi lại mã OTP');
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể gửi lại');
        } finally {
            setResendLoading(false);
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            <View style={styles.topSection}>
                <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
                    <View style={styles.logoCircle}><Ionicons name="mail-open" size={30} color="#fff" /></View>
                    <Text style={styles.brandTitle}>Xác minh tài khoản</Text>
                    <Text style={styles.brandSub}>Đã gửi mã tới: {email}</Text>
                </Animated.View>
            </View>

            <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: slideAnim }] }]}>
                <View style={{ padding: 24 }}>
                    <Text style={styles.sheetTitle}>Nhập mã OTP</Text>
                    
                    <View style={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <View key={index} style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}>
                                <TextInput
                                    ref={el => inputRefs.current[index] = el}
                                    style={styles.otpDigit}
                                    keyboardType="number-pad"
                                    maxLength={1}
                                    value={digit}
                                    onChangeText={t => handleChange(t, index)}
                                    onKeyPress={e => handleKeyPress(e, index)}
                                    selectTextOnFocus
                                />
                            </View>
                        ))}
                    </View>

                    <TouchableOpacity style={[styles.mainBtn, loading && { opacity: 0.7 }]} onPress={handleVerify} disabled={loading}>
                        <Text style={styles.mainBtnText}>{loading ? 'Đang xử lý...' : 'XÁC NHẬN'}</Text>
                    </TouchableOpacity>

                    <View style={styles.registerRow}>
                        <Text style={styles.registerText}>Không nhận được mã? </Text>
                        <TouchableOpacity onPress={handleResend} disabled={resendLoading}>
                            <Text style={styles.registerHighlight}>{resendLoading ? 'Đang gửi...' : 'Gửi lại'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#4f46e5' },
    topSection: {
        flex: 0.35,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 20,
    },
    logoCircle: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    logoLetter: { fontSize: 28, fontWeight: '900', color: '#fff' },
    brandTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4, letterSpacing: 1 },
    brandSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
    bottomSheet: {
        flex: 0.65,
        backgroundColor: '#fff',
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 20,
    },
    sheetTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 24,
    },
    inputWrapper: { marginBottom: 16 },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f1f5f9',
        borderRadius: 20,
        paddingHorizontal: 20,
        height: 60,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    inputContainerFocused: {
        backgroundColor: '#fff',
        borderColor: '#4f46e5',
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    floatingLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#4f46e5',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: '#111827',
        fontWeight: '500',
        padding: 0,
        height: '100%',
    },
    mainBtn: {
        backgroundColor: '#4f46e5',
        borderRadius: 999,
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
        marginTop: 10,
        marginBottom: 20,
    },
    mainBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 1 },
    registerRow: { flexDirection: 'row', justifyContent: 'center' },
    registerText: { color: '#6b7280', fontSize: 14 },
    registerHighlight: { color: '#4f46e5', fontSize: 14, fontWeight: '700' },
    otpContainer: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 20 },
    otpBox: {
        width: 48,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    otpBoxFilled: {
        borderColor: '#4f46e5',
        backgroundColor: '#fff',
    },
    otpDigit: { fontSize: 24, fontWeight: '700', color: '#111827' },
});

