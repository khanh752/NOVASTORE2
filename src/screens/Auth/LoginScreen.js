import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    Easing,
    Keyboard,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Platform
} from 'react-native';
import api, { setAuthToken } from '../../services/api';
import customAlert from '../../utils/customAlert';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

function ModernInput({ label, icon, value, onChangeText, secureTextEntry, disabled, autoCapitalize }) {
    const [focused, setFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    
    return (
        <View style={styles.inputWrapper}>
            <View style={[styles.inputContainer, focused && styles.inputContainerFocused]}>
                <Ionicons name={icon} size={20} color={focused ? '#4f46e5' : '#9ca3af'} style={{ marginRight: 12 }} />
                <View style={{ flex: 1 }}>
                    {value.length > 0 || focused ? (
                        <Text style={styles.floatingLabel}>{label}</Text>
                    ) : null}
                    <TextInput
                        style={[styles.input, (value.length > 0 || focused) && { marginTop: 4, height: 24 }]}
                        value={value}
                        onChangeText={onChangeText}
                        placeholder={focused ? '' : label}
                        placeholderTextColor="#9ca3af"
                        secureTextEntry={secureTextEntry && !showPassword}
                        editable={!disabled}
                        autoCapitalize={autoCapitalize}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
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

export default function LoginScreen({ navigation }) {
    const [username, setUsername] = useState('');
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

    const handleLogin = async () => {
        if (!username.trim() || !password.trim()) {
            customAlert('Lỗi', 'Vui lòng nhập đầy đủ thông tin');
            return;
        }
        setLoading(true);
        try {
            const res = await api.post('/login', { username: username.trim(), password });
            if (res.data?.requiresVerification) {
                setLoading(false);
                customAlert('Cần xác minh', 'Vui lòng xác minh tài khoản');
                return;
            }
            if (res.data?.token) setAuthToken(res.data.token);
            try {
                await AsyncStorage.setItem('TOKEN', res.data.token);
                await AsyncStorage.setItem('USER_ROLE', res.data.role || 'customer');
            } catch (e) {}

            setLoading(false);
            if (res.data?.role === 'admin') navigation.replace('AdminDashboard');
            else navigation.replace('MainApp');
        } catch (e) {
            setLoading(false);
            customAlert('Lỗi', e.response?.data?.message || 'Đăng nhập thất bại');
        }
    };

    return (
        <View style={styles.root}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            
            {/* Top Section */}
            <View style={styles.topSection}>
                <Animated.View style={{ opacity: fadeAnim, alignItems: 'center' }}>
                    <View style={styles.logoCircle}>
                        <Text style={styles.logoLetter}>N</Text>
                    </View>
                    <Text style={styles.brandTitle}>NovaStore</Text>
                    <Text style={styles.brandSub}>Đăng nhập để tiếp tục trải nghiệm</Text>
                </Animated.View>
            </View>

            {/* Bottom Sheet */}
            <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: slideAnim }] }]}>
                <ScrollView 
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: 24, paddingBottom: keyboardHeight + 40 }}
                >
                    <Text style={styles.sheetTitle}>Đăng Nhập</Text>
                    
                    <ModernInput 
                        label="Tài khoản / Email" 
                        icon="person-outline" 
                        value={username} 
                        onChangeText={setUsername} 
                        disabled={loading}
                        autoCapitalize="none"
                    />
                    
                    <ModernInput 
                        label="Mật khẩu" 
                        icon="lock-closed-outline" 
                        value={password} 
                        onChangeText={setPassword} 
                        secureTextEntry
                        disabled={loading}
                    />

                    <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgotBtn}>
                        <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.loginBtn, loading && { opacity: 0.7 }]} 
                        onPress={handleLogin} 
                        disabled={loading}
                    >
                        <Text style={styles.loginBtnText}>{loading ? 'Đang xử lý...' : 'ĐĂNG NHẬP'}</Text>
                    </TouchableOpacity>

                    <View style={styles.registerRow}>
                        <Text style={styles.registerText}>Chưa có tài khoản? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={styles.registerHighlight}>Đăng ký ngay</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#4f46e5' }, // Indigo background
    topSection: {
        flex: 0.45,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 40,
    },
    logoCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    logoLetter: { fontSize: 32, fontWeight: '900', color: '#fff' },
    brandTitle: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 8, letterSpacing: 1 },
    brandSub: { fontSize: 15, color: 'rgba(255,255,255,0.8)' },
    bottomSheet: {
        flex: 0.55,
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
    inputWrapper: { marginBottom: 20 },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f1f5f9', // Very subtle gray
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
    forgotBtn: { alignSelf: 'flex-end', marginBottom: 24, marginTop: -4 },
    forgotText: { fontSize: 14, color: '#4f46e5', fontWeight: '600' },
    loginBtn: {
        backgroundColor: '#4f46e5',
        borderRadius: 999, // Capsule shape
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
        marginBottom: 24,
    },
    loginBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 1 },
    registerRow: { flexDirection: 'row', justifyContent: 'center' },
    registerText: { color: '#6b7280', fontSize: 14 },
    registerHighlight: { color: '#4f46e5', fontSize: 14, fontWeight: '700' },
});
