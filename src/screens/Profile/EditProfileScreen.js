import customAlert from '../../utils/customAlert';
import React, { useEffect, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, StyleSheet, SafeAreaView, Platform, StatusBar } from 'react-native';
import { TextInput, Button, Text, Menu } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../../services/api';

export default function EditProfileScreen({ navigation }) {
    const [user, setUser] = useState({
        name: '',
        phone: '',
        avatar: '',
        bio: '',
        gender: '',
        birthday: '',
        email: ''
    });
    const [loading, setLoading] = useState(false);
    const [genderMenuVisible, setGenderMenuVisible] = useState(false);
    
    // Date Picker state
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [date, setDate] = useState(new Date());

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const res = await api.get('/profile');
                const data = res.data || {};
                setUser({
                    name: data.name || '',
                    phone: data.phone || '',
                    avatar: data.avatar || '',
                    bio: data.bio || '',
                    gender: data.gender || '',
                    birthday: data.birthday || '',
                    email: data.email || ''
                });
            } catch (e) {
                console.log('Load profile error:', e);
                customAlert('Lỗi', 'Không thể tải thông tin hồ sơ');
            }
        };
        loadProfile();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({ base64: true, quality: 0.5 });
        if (!result.canceled) setUser({ ...user, avatar: `data:image/jpeg;base64,${result.assets[0].base64}` });
    };

    const handleSave = async () => {
        if (!user.name?.trim()) return customAlert('Lỗi', 'Vui lòng nhập họ tên');
        
        setLoading(true);
        try {
            const res = await api.put('/profile/update', { 
                avatar: user.avatar,
                name: user.name, 
                phone: user.phone,
                bio: user.bio,
                gender: user.gender,
                birthday: user.birthday
            });
            
            customAlert('Thành công', 'Thông tin hồ sơ đã được cập nhật!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể cập nhật hồ sơ');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDatePicker = () => {
        if (user.birthday) {
            const parts = user.birthday.split('/');
            if (parts.length === 3) {
                const parsedDate = new Date(parts[2], parts[1] - 1, parts[0]);
                if (!isNaN(parsedDate)) setDate(parsedDate);
            }
        }
        setShowDatePicker(true);
    };

    const handleDateChange = (event, selectedDate) => {
        setShowDatePicker(Platform.OS === 'ios');
        if (selectedDate) {
            setDate(selectedDate);
            const day = selectedDate.getDate().toString().padStart(2, '0');
            const month = (selectedDate.getMonth() + 1).toString().padStart(2, '0');
            const year = selectedDate.getFullYear();
            setUser({ ...user, birthday: `${day}/${month}/${year}` });
        }
    };

    const renderField = (label, value, isDisabled = false) => (
        <View style={styles.readonlyField}>
            <Text style={styles.readonlyLabel}>{label}</Text>
            <Text style={[styles.readonlyValue, isDisabled && { color: '#94a3b8' }]}>{value || 'Chưa thiết lập'}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Sửa hồ sơ</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Avatar Section */}
                <View style={styles.avatarSection}>
                    <TouchableOpacity onPress={pickImage} style={styles.avatarWrapper}>
                        <Image source={{ uri: user.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }} style={styles.avatar} />
                        <View style={styles.editIconWrapper}>
                            <Ionicons name="camera" size={18} color="#fff" />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Info Fields */}
                <View style={styles.cardSection}>
                    <Text style={styles.sectionHeaderTitle}>Thông tin cá nhân</Text>
                    <TextInput
                        label="Họ tên"
                        value={user.name}
                        onChangeText={t => setUser({ ...user, name: t })}
                        mode="outlined"
                        style={styles.input}
                        outlineColor="#e2e8f0"
                        activeOutlineColor="#4f46e5"
                        textColor="#1e293b"
                        theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
                    />
                    <TextInput
                        label="Số điện thoại"
                        value={user.phone}
                        onChangeText={t => setUser({ ...user, phone: t })}
                        mode="outlined"
                        style={styles.input}
                        keyboardType="phone-pad"
                        outlineColor="#e2e8f0"
                        activeOutlineColor="#4f46e5"
                        textColor="#1e293b"
                        theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
                    />
                    <TextInput
                        label="Tiểu sử"
                        value={user.bio}
                        onChangeText={t => setUser({ ...user, bio: t })}
                        mode="outlined"
                        placeholder="Một câu ngắn về bạn"
                        multiline={true}
                        numberOfLines={4}
                        style={[styles.input, { minHeight: 100, marginBottom: 0 }]}
                        outlineColor="#e2e8f0"
                        activeOutlineColor="#4f46e5"
                        textColor="#1e293b"
                        theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
                    />
                </View>

                <View style={styles.cardSection}>
                    <Text style={styles.sectionHeaderTitle}>Thông tin bổ sung</Text>
                    
                    <View style={styles.menuContainer}>
                        <Menu
                            visible={genderMenuVisible}
                            onDismiss={() => setGenderMenuVisible(false)}
                            anchor={
                                <TouchableOpacity 
                                    style={styles.dropdownTrigger} 
                                    onPress={() => setGenderMenuVisible(true)}
                                >
                                    <View>
                                        <Text style={styles.dropdownLabel}>Giới tính</Text>
                                        <Text style={[styles.dropdownValue, !user.gender && { color: '#94a3b8' }]}>
                                            {user.gender || 'Chọn giới tính'}
                                        </Text>
                                    </View>
                                    <Ionicons name="chevron-down" size={20} color="#94a3b8" />
                                </TouchableOpacity>
                            }
                        >
                            <Menu.Item onPress={() => { setUser({...user, gender: 'Nam'}); setGenderMenuVisible(false); }} title="Nam" />
                            <Menu.Item onPress={() => { setUser({...user, gender: 'Nữ'}); setGenderMenuVisible(false); }} title="Nữ" />
                            <Menu.Item onPress={() => { setUser({...user, gender: 'Khác'}); setGenderMenuVisible(false); }} title="Khác" />
                        </Menu>
                    </View>
                    
                    {Platform.OS === 'web' ? (
                        <TextInput
                            label="Ngày sinh"
                            value={user.birthday}
                            onChangeText={t => setUser({ ...user, birthday: t })}
                            mode="outlined"
                            placeholder="DD/MM/YYYY"
                            style={[styles.input, { marginBottom: 0 }]}
                            outlineColor="#e2e8f0"
                            activeOutlineColor="#4f46e5"
                            textColor="#1e293b"
                            theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
                            right={<TextInput.Icon icon="calendar-outline" color="#94a3b8" />}
                        />
                    ) : (
                        <>
                            <TouchableOpacity 
                                style={[styles.dropdownTrigger, { marginBottom: 0 }]} 
                                onPress={handleOpenDatePicker}
                            >
                                <View>
                                    <Text style={styles.dropdownLabel}>Ngày sinh</Text>
                                    <Text style={[styles.dropdownValue, !user.birthday && { color: '#94a3b8' }]}>
                                        {user.birthday || 'DD/MM/YYYY'}
                                    </Text>
                                </View>
                                <Ionicons name="calendar-outline" size={20} color="#94a3b8" />
                            </TouchableOpacity>

                            {showDatePicker && (
                                <DateTimePicker
                                    value={date}
                                    mode="date"
                                    display="default"
                                    onChange={handleDateChange}
                                    maximumDate={new Date()}
                                />
                            )}
                        </>
                    )}
                </View>

                <View style={styles.cardSection}>
                    <Text style={styles.sectionHeaderTitle}>Tài khoản</Text>
                    {renderField('Email', user.email, true)}
                </View>
            </ScrollView>

            <View style={styles.bottomBar}>
                <Button 
                    mode="contained" 
                    onPress={handleSave} 
                    style={styles.saveBtn}
                    labelStyle={styles.saveBtnText}
                    loading={loading}
                    disabled={loading}
                >
                    {loading ? 'Đang lưu...' : 'Lưu thông tin'}
                </Button>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingTop: Platform.OS === 'ios' ? 10 : 30,
        paddingBottom: 16,
        backgroundColor: '#fff',
    },
    backBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1e293b',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 20,
    },
    avatarSection: {
        alignItems: 'center',
        paddingTop: 10,
        paddingBottom: 20,
    },
    avatarWrapper: {
        position: 'relative',
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
    },
    avatar: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#fff',
        borderWidth: 4,
        borderColor: '#fff',
    },
    editIconWrapper: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#4f46e5',
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
    },
    cardSection: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 2,
    },
    sectionHeaderTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 16,
    },
    input: {
        backgroundColor: '#fff',
        marginBottom: 16,
        fontSize: 15,
    },
    menuContainer: {
        marginBottom: 16,
    },
    dropdownTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
    },
    dropdownLabel: {
        fontSize: 12,
        color: '#94a3b8',
        marginBottom: 4,
    },
    dropdownValue: {
        fontSize: 15,
        color: '#1e293b',
    },
    readonlyField: {
        backgroundColor: '#f8fafc',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    readonlyLabel: {
        fontSize: 12,
        color: '#94a3b8',
        marginBottom: 4,
    },
    readonlyValue: {
        fontSize: 15,
        color: '#1e293b',
        fontWeight: '600'
    },
    bottomBar: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 16,
    },
    saveBtn: {
        backgroundColor: '#4f46e5',
        borderRadius: 28,
        height: 56,
        justifyContent: 'center',
    },
    saveBtnText: {
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    }
});
