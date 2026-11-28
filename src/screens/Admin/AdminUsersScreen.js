import customAlert from '../../utils/customAlert';
import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, TextInput as RNTextInput } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import api from '../../services/api';

export default function AdminUsersScreen({ navigation }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    const loadUsers = useCallback(async (pageToLoad = 1, append = false) => {
        if (append) setLoadingMore(true);
        else setLoading(true);
        try {
            const res = await api.get(`/admin/users?page=${pageToLoad}&limit=15${search ? `&search=${encodeURIComponent(search)}` : ''}`);
            const data = res.data;
            setUsers(prev => append ? [...prev, ...(data.items || [])] : (data.items || []));
            setHasMore(data.hasMore || false);
            setPage(pageToLoad);
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể tải danh sách người dùng');
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, [search]);

    useEffect(() => { loadUsers(1); }, [search]);

    const handleToggleRole = (user) => {
        const newRole = user.role === 'admin' ? 'customer' : 'admin';
        customAlert(
            'Thay đổi quyền',
            `Đổi quyền của "${user.username}" thành "${newRole}"?`,
            [
                { text: 'Huỷ', style: 'cancel' },
                {
                    text: 'Xác nhận', onPress: async () => {
                        try {
                            await api.post('/admin/users/role', { userId: user.id, newRole });
                            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: newRole } : u));
                            customAlert('Thành công', `Đã đổi quyền thành ${newRole}`);
                        } catch (e) {
                            customAlert('Lỗi', e.response?.data?.message || 'Không thể cập nhật quyền');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteUser = (user) => {
        if (user.role === 'admin') {
            customAlert('Không thể xóa', 'Không thể xóa tài khoản Admin.');
            return;
        }
        customAlert(
            '⚠️ Xác nhận xóa',
            `Bạn có chắc muốn xóa tài khoản "${user.username}"?\n\nThao tác này sẽ xóa toàn bộ dữ liệu liên quan (đơn hàng, giỏ hàng, đánh giá...) và KHÔNG THỂ HOÀN TÁC.`,
            [
                { text: 'Huỷ', style: 'cancel' },
                {
                    text: 'Xóa', style: 'destructive',
                    onPress: async () => {
                        try {
                            await api.delete(`/admin/users/${user.id}`);
                            setUsers(prev => prev.filter(u => u.id !== user.id));
                            customAlert('Thành công', `Đã xóa tài khoản "${user.username}".`);
                        } catch (e) {
                            customAlert('Lỗi', e.response?.data?.message || 'Không thể xóa tài khoản');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }) => (
        <View style={styles.userCard}>
            <Image
                source={{ uri: item.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }}
                style={styles.avatar}
                contentFit="cover"
            />
            <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <Text style={styles.userName}>{item.name || item.username}</Text>
                    <View style={[styles.roleBadge, item.role === 'admin' ? styles.roleAdmin : styles.roleCustomer]}>
                        <Text style={styles.roleText}>{item.role || 'customer'}</Text>
                    </View>
                </View>
                <Text style={styles.userMeta}>@{item.username} • {item.email}</Text>
                <Text style={styles.userMeta}>
                    {item.phone || 'Chưa có SĐT'} • {item.points || 0} điểm •
                    {item.isVerified ? ' ✅ Verified' : ' ❌ Unverified'}
                </Text>
            </View>

            {/* Nút đổi quyền */}
            <TouchableOpacity onPress={() => handleToggleRole(item)} style={styles.actionBtn}>
                <Ionicons
                    name={item.role === 'admin' ? 'shield-checkmark' : 'shield-outline'}
                    size={20}
                    color={item.role === 'admin' ? '#dc2626' : '#9ca3af'}
                />
            </TouchableOpacity>

            {/* Nút xóa tài khoản */}
            <TouchableOpacity onPress={() => handleDeleteUser(item)} style={[styles.actionBtn, { marginLeft: 2 }]}>
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={22} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Quản lý Người dùng</Text>
                <TouchableOpacity onPress={() => loadUsers(1)} style={styles.refreshBtn}>
                    <Ionicons name="refresh-outline" size={20} color="#fff" />
                </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchRow}>
                <Ionicons name="search-outline" size={18} color="#9ca3af" style={{ marginRight: 8 }} />
                <RNTextInput
                    style={styles.searchInput}
                    placeholder="Tìm theo tên, username, email..."
                    value={search}
                    onChangeText={setSearch}
                    placeholderTextColor="#9ca3af"
                />
            </View>

            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator animating color="#4f46e5" />
                </View>
            ) : (
                <FlatList
                    data={users}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
                    onEndReached={() => hasMore && !loadingMore && loadUsers(page + 1, true)}
                    onEndReachedThreshold={0.2}
                    ListFooterComponent={loadingMore ? <ActivityIndicator animating color="#4f46e5" /> : null}
                    ListEmptyComponent={<Text style={{ textAlign: 'center', color: '#64748b', marginTop: 40 }}>Không có người dùng nào.</Text>}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    header: {
        paddingTop: 48, paddingBottom: 16, paddingHorizontal: 20,
        backgroundColor: '#4f46e5', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
        shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 8,
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff', flex: 1, marginLeft: 16, letterSpacing: 0.5 },
    refreshBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12 },
    searchRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#fff', marginHorizontal: 16, marginTop: 20, marginBottom: 4, paddingHorizontal: 16,
        borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 2 }, elevation: 2,
    },
    searchInput: { flex: 1, fontSize: 14, color: '#1e293b', paddingVertical: 12 },
    userCard: {
        flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20,
        padding: 16, marginBottom: 16, alignItems: 'center', gap: 12,
        shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
    },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#f1f5f9' },
    userName: { fontSize: 15, fontWeight: '700', color: '#1e293b' },
    userMeta: { fontSize: 12, color: '#64748b', marginTop: 4 },
    roleBadge: {
        paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    },
    roleAdmin: { backgroundColor: '#fee2e2' },
    roleCustomer: { backgroundColor: '#f1f5f9' },
    roleText: { fontSize: 11, fontWeight: '700', color: '#475569' },
    actionBtn: { padding: 8, borderRadius: 12, backgroundColor: '#f8fafc' },
});
