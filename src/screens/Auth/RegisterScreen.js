import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Keyboard, Animated, Dimensions, ScrollView, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import customAlert from '../../utils/customAlert';
import api from '../../services/api';

const { height } = Dimensions.get('window');


function ModernInput({ label, icon, value, onChangeText, secureTextEntry, disabled, autoCapitalize }) {
    const [focused, setFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    return (
        <View style={styles.inputWrapper}>
            <View style={[styles.inputContainer, focused && styles.inputContainerFocused]}>
                <Ionicons name={icon} size={20} color={focused ? '#4f46e5' : '#9ca3af'} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                    {value.length > 0 || focused ? <Text style={styles.floatingLabel}>{label}</Text> : null}
                    <TextInput
                        style={[styles.input, (value.length > 0 || focused) && { marginTop: 4, height: 24 }]}
                        value={value} onChangeText={onChangeText}
                        placeholder={focused ? '' : label} placeholderTextColor="#9ca3af"
                        secureTextEntry={secureTextEntry && !showPassword}
                        editable={!disabled} autoCapitalize={autoCapitalize}
                        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                    />
                </View>
                {secureTextEntry && (
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                        <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#9ca3af" />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

export default function RegisterScreen({ navigation }) {
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    const slideAnim = useRef(new Animated.Value(height)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const kShow = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', e => setKeyboardHeight(e.endCoordinates.height));
        const kHide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardHeight(0));

        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true })
        ]).start();

        return () => { kShow.remove(); kHide.remove(); };
    }, []);

    const handleRegister = async () => {
        if (!name.trim() || !username.trim() || !email.trim() || !password.trim()) {
            customAlert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
            return;
        }
        setLoading(true);
        try {
            await api.post('/register', { name: name.trim(), username: username.trim(), email: email.trim(), password });
            setLoading(false);
            customAlert('Thành công', 'Đăng ký thành công! Vui lòng kiểm tra email để nhận mã OTP xác minh.', [
                { text: 'OK', onPress: () => navigation.navigate('VerifyAccount', { email: email.trim() }) }
            ]);
        } catch (e) {
            setLoading(false);
            customAlert('Lỗi', e.response?.data?.message || 'Không thể đăng ký');
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            <View style={styles.topSection}>
                <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
                    <View style={styles.logoCircle}><Text style={styles.logoLetter}>N</Text></View>
                    <Text style={styles.brandTitle}>NovaStore</Text>
                    <Text style={styles.brandSub}>Tạo tài khoản mới</Text>
                </Animated.View>
            </View>

            <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: slideAnim }] }]}>
                <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: keyboardHeight + 40 }} showsVerticalScrollIndicator={false}>
                    <Text style={styles.sheetTitle}>Đăng Ký</Text>
                    <ModernInput label="Họ và tên" icon="person-outline" value={name} onChangeText={setName} disabled={loading} />
                    <ModernInput label="Tài khoản đăng nhập" icon="id-card-outline" value={username} onChangeText={setUsername} autoCapitalize="none" disabled={loading} />
                    <ModernInput label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" disabled={loading} />
                    <ModernInput label="Mật khẩu" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry disabled={loading} />

                    <TouchableOpacity style={[styles.mainBtn, loading && { opacity: 0.7 }]} onPress={handleRegister} disabled={loading}>
                        <Text style={styles.mainBtnText}>{loading ? 'Đang xử lý...' : 'TẠO TÀI KHOẢN'}</Text>
                    </TouchableOpacity>

                    <View style={styles.registerRow}>
                        <Text style={styles.registerText}>Đã có tài khoản? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={styles.registerHighlight}>Đăng nhập</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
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

