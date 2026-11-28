import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

export default function NotificationScreen({ navigation }) {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    const load = async () => {
        setLoading(true);
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data || []);
        } catch (e) {
            console.log('Load notifications error:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', load);
        return unsubscribe;
    }, [navigation]);

    const markAllAsRead = async () => {
        try {
            await api.post('/notifications/read-all');
            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
        } catch (error) {
            console.log("Error marking as read", error);
        }
    };

    const renderItem = ({ item }) => (
        <View style={[styles.card, !item.isRead && styles.unreadCard]}>
            <View style={[styles.iconContainer, !item.isRead && { backgroundColor: '#eef2ff' }]}>
                <Ionicons name="notifications" size={24} color={!item.isRead ? '#4f46e5' : '#94a3b8'} />
            </View>
            <View style={styles.textContainer}>
                <Text style={[styles.title, !item.isRead && styles.unreadText]}>{item.title}</Text>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>{new Date(item.createdAt).toLocaleString('vi-VN')}</Text>
            </View>
            {!item.isRead && <View style={styles.unreadDot} />}
        </View>
    );

    if (loading) return <View style={styles.center}><ActivityIndicator animating color="#4f46e5" /></View>;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Thông báo</Text>
                {notifications.some(n => !n.isRead) ? (
                    <TouchableOpacity onPress={markAllAsRead} style={styles.checkAllBtn}>
                        <Ionicons name="checkmark-done" size={24} color="#4f46e5" />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 44 }} /> 
                )}
            </View>

            {notifications.length === 0 ? (
                <View style={styles.center}>
                    <View style={styles.emptyIconBox}>
                        <Ionicons name="notifications-off-outline" size={48} color="#94a3b8" />
                    </View>
                    <Text style={styles.emptyText}>Bạn chưa có thông báo nào.</Text>
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingBottom: 16, paddingHorizontal: 12 },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    checkAllBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
    emptyIconBox: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyText: { color: '#64748b', fontSize: 16, fontWeight: '500' },
    
    card: { flexDirection: 'row', alignItems: 'flex-start', padding: 20, backgroundColor: '#ffffff', borderRadius: 24, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 8 },
    unreadCard: { backgroundColor: '#fdfdff', borderColor: '#eef2ff', borderWidth: 2 },
    iconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
    textContainer: { flex: 1 },
    title: { fontSize: 15, fontWeight: '700', color: '#475569', marginBottom: 6 },
    unreadText: { color: '#1e293b', fontWeight: '800' },
    message: { fontSize: 14, color: '#64748b', marginBottom: 8, lineHeight: 20 },
    time: { fontSize: 12, color: '#94a3b8', fontWeight: '500' },
    unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#4f46e5', marginTop: 12, marginLeft: 8 }
});
