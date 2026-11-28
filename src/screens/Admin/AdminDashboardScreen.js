import customAlert from '../../utils/customAlert';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, TouchableOpacity, View, Animated, Platform } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAuthToken } from '../../services/api';

const { width } = Dimensions.get('window');

const STATUS_COLORS = {
    NEW: '#f59e0b', CONFIRMED: '#3b82f6', PREPARING: '#8b5cf6',
    SHIPPING: '#06b6d4', DELIVERED: '#10b981', CANCELLED: '#ef4444',
};
const STATUS_LABELS = {
    NEW: 'Mới', CONFIRMED: 'Xác nhận', PREPARING: 'Chuẩn bị',
    SHIPPING: 'Vận chuyển', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy',
};

function getMedal(index) {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
}

export default function AdminDashboardScreen({ navigation }) {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const loadStats = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/dashboard');
            setStats(res.data);
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể tải thống kê.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadStats(); }, []);

    const handleLogout = async () => {
        await AsyncStorage.multiRemove(['TOKEN', 'USER_ROLE']);
        setAuthToken(null);
        navigation.replace('Login');
    };

    return (
        <View style={styles.container}>
            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator animating color="#4f46e5" size="large" />
                </View>
            ) : (
                <Animated.ScrollView style={{ flex: 1, opacity: fadeAnim }} showsVerticalScrollIndicator={false} bounces={false}>
                    
                    {/* 1. HERO BANNER */}
                    <LinearGradient
                        colors={['#4338ca', '#6366f1']}
                        style={styles.heroBanner}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.headerTop}>
                            <View>
                                <Text style={styles.subGreetingText}>NovaStore Management</Text>
                            </View>
                            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                                <Ionicons name="log-out-outline" size={22} color="#fff" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.revenueContainer}>
                            <Text style={styles.revenueLabel}>Doanh thu tháng này</Text>
                            <Text style={styles.revenueValue}>
                                {(stats?.revenue?.thisMonth || 0).toLocaleString()} ₫
                            </Text>
                            <View style={styles.revenueSubRow}>
                                <View style={styles.revenueSubItem}>
                                    <Text style={styles.revenueSubLabel}>Tháng trước</Text>
                                    <Text style={styles.revenueSubValue}>{(stats?.revenue?.lastMonth || 0).toLocaleString()} ₫</Text>
                                </View>
                                <View style={styles.revenueDivider} />
                                <View style={styles.revenueSubItem}>
                                    <Text style={styles.revenueSubLabel}>Tổng doanh thu</Text>
                                    <Text style={styles.revenueSubValue}>{(stats?.revenue?.total || 0).toLocaleString()} ₫</Text>
                                </View>
                            </View>
                        </View>
                    </LinearGradient>

                    {/* 2. FLOATING OVERVIEW CARD */}
                    <View style={styles.floatingOverview}>
                        <View style={styles.overviewItem}>
                            <View style={[styles.overviewIcon, { backgroundColor: '#eef2ff' }]}>
                                <Ionicons name="cube" size={22} color="#4f46e5" />
                            </View>
                            <Text style={styles.overviewValue}>{stats?.totalProducts || 0}</Text>
                            <Text style={styles.overviewLabel}>Sản phẩm</Text>
                        </View>
                        <View style={styles.overviewDivider} />
                        <View style={styles.overviewItem}>
                            <View style={[styles.overviewIcon, { backgroundColor: '#eff6ff' }]}>
                                <Ionicons name="people" size={22} color="#3b82f6" />
                            </View>
                            <Text style={styles.overviewValue}>{stats?.totalUsers || 0}</Text>
                            <Text style={styles.overviewLabel}>Khách hàng</Text>
                        </View>
                        <View style={styles.overviewDivider} />
                        <View style={styles.overviewItem}>
                            <View style={[styles.overviewIcon, { backgroundColor: '#f5f3ff' }]}>
                                <Ionicons name="receipt" size={22} color="#8b5cf6" />
                            </View>
                            <Text style={styles.overviewValue}>{stats?.totalOrders || 0}</Text>
                            <Text style={styles.overviewLabel}>Đơn hàng</Text>
                        </View>
                    </View>

                    {/* 3. QUICK ACTIONS */}
                    <View style={styles.quickActionsContainer}>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('AdminProducts')}>
                            <View style={[styles.actionIconCircle, { backgroundColor: '#fee2e2' }]}>
                                <Ionicons name="phone-portrait" size={26} color="#ef4444" />
                            </View>
                            <Text style={styles.actionText}>Sản phẩm</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('AdminOrders')}>
                            <View style={[styles.actionIconCircle, { backgroundColor: '#dbeafe' }]}>
                                <Ionicons name="list" size={26} color="#3b82f6" />
                            </View>
                            <Text style={styles.actionText}>Đơn hàng</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('AdminUsers')}>
                            <View style={[styles.actionIconCircle, { backgroundColor: '#d1fae5' }]}>
                                <Ionicons name="person-add" size={26} color="#10b981" />
                            </View>
                            <Text style={styles.actionText}>Tài khoản</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('AdminChatList')}>
                            <View style={[styles.actionIconCircle, { backgroundColor: '#fdf2f8' }]}>
                                <Ionicons name="chatbubbles" size={26} color="#ec4899" />
                            </View>
                            <Text style={styles.actionText}>Tin nhắn</Text>
                        </TouchableOpacity>
                    </View>

                    {/* 4. TÌNH TRẠNG ĐƠN HÀNG (HORIZONTAL SCROLL) */}
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Trạng thái đơn hàng</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('AdminOrders')}>
                            <Text style={styles.seeAllText}>Xem tất cả</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusScroll}>
                        {Object.entries(STATUS_LABELS).map(([key, label]) => (
                            <View key={key} style={styles.statusCard}>
                                <View style={[styles.statusIconBg, { backgroundColor: STATUS_COLORS[key] + '20' }]}>
                                    <Ionicons name="cube-outline" size={20} color={STATUS_COLORS[key]} />
                                </View>
                                <Text style={styles.statusCount}>{stats?.orderByStatus?.[key] || 0}</Text>
                                <Text style={styles.statusLabelName}>{label}</Text>
                            </View>
                        ))}
                    </ScrollView>

                    {/* 5. LEADERBOARD TOP 5 */}
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Bảng Vàng Bán Chạy</Text>
                        <Ionicons name="trophy" size={20} color="#f59e0b" />
                    </View>
                    <View style={styles.topProductList}>
                        {(stats?.topProducts || []).map((p, i) => (
                            <View key={p.id} style={styles.topProductRow}>
                                <View style={styles.rankBadge}>
                                    <Text style={[
                                        styles.topProductRank, 
                                        i < 3 ? { fontSize: 24 } : { fontSize: 16, color: '#64748b' }
                                    ]}>
                                        {getMedal(i)}
                                    </Text>
                                </View>
                                <View style={{ flex: 1, paddingLeft: 10 }}>
                                    <Text style={[styles.topProductName, i === 0 && styles.top1Name]} numberOfLines={1}>{p.name}</Text>
                                    <Text style={styles.topProductSold}>Đã bán: <Text style={{fontWeight:'bold', color: '#4f46e5'}}>{p.soldQuantity}</Text></Text>
                                </View>
                                <Text style={styles.topProductPrice}>{p.price.toLocaleString()} ₫</Text>
                            </View>
                        ))}
                        {(!stats?.topProducts || stats?.topProducts.length === 0) && (
                            <View style={{ padding: 20, alignItems: 'center' }}>
                                <Text style={{ color: '#94a3b8' }}>Chưa có dữ liệu sản phẩm</Text>
                            </View>
                        )}
                    </View>

                    <View style={{ height: 60 }} />
                </Animated.ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    
    // 1. HERO BANNER
    heroBanner: {
        paddingTop: Platform.OS === 'android' ? 50 : 20,
        paddingBottom: 70, // Create space for floating card
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    greetingText: { fontSize: 18, color: '#e0e7ff', fontWeight: '500' },
    subGreetingText: { fontSize: 24, color: '#fff', fontWeight: 'bold', marginTop: 2 },
    logoutBtn: { 
        width: 44, height: 44, borderRadius: 22, 
        backgroundColor: 'rgba(255,255,255,0.2)', 
        alignItems: 'center', justifyContent: 'center'
    },
    revenueContainer: { marginTop: 30, alignItems: 'center' },
    revenueLabel: { color: '#c7d2fe', fontSize: 14, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
    revenueValue: { color: '#fff', fontSize: 40, fontWeight: '900', marginVertical: 8, letterSpacing: 1 },
    revenueSubRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, backgroundColor: 'rgba(255,255,255,0.15)', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20 },
    revenueSubItem: { alignItems: 'center' },
    revenueSubLabel: { color: '#e0e7ff', fontSize: 12, marginBottom: 2 },
    revenueSubValue: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
    revenueDivider: { width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 20 },

    // 2. FLOATING OVERVIEW CARD
    floatingOverview: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginTop: -45, // Pull it up into the banner
        borderRadius: 24,
        paddingVertical: 20,
        paddingHorizontal: 10,
        elevation: 8,
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    overviewItem: { flex: 1, alignItems: 'center' },
    overviewIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    overviewValue: { fontSize: 22, fontWeight: 'bold', color: '#1e293b' },
    overviewLabel: { fontSize: 13, color: '#64748b', marginTop: 2, fontWeight: '500' },
    overviewDivider: { width: 1, height: 40, backgroundColor: '#f1f5f9' },

    // 3. QUICK ACTIONS
    quickActionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 25,
        marginTop: 30,
        marginBottom: 10,
    },
    actionBtn: { alignItems: 'center', width: 70 },
    actionIconCircle: {
        width: 60, height: 60, borderRadius: 30,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 8,
        elevation: 2,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4,
    },
    actionText: { fontSize: 13, color: '#475569', fontWeight: '600', textAlign: 'center' },

    // 4. HORIZONTAL SCROLL STATUS
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 30, marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
    seeAllText: { fontSize: 14, color: '#4f46e5', fontWeight: '600' },
    statusScroll: { paddingHorizontal: 16, paddingBottom: 10 },
    statusCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        marginLeft: 4,
        marginRight: 12,
        width: 130,
        elevation: 3,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8,
    },
    statusIconBg: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    statusCount: { fontSize: 26, fontWeight: '900', color: '#1e293b' },
    statusLabelName: { fontSize: 13, color: '#64748b', fontWeight: '600', marginTop: 2 },

    // 5. LEADERBOARD
    topProductList: { 
        marginHorizontal: 20, backgroundColor: '#fff', borderRadius: 24, 
        overflow: 'hidden', elevation: 3,
        shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.05, shadowRadius: 12,
        paddingVertical: 8,
    },
    topProductRow: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#f8fafc',
    },
    rankBadge: { width: 36, alignItems: 'center', justifyContent: 'center' },
    topProductRank: { fontWeight: '800' },
    topProductName: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 2 },
    top1Name: { fontSize: 15, fontWeight: '800', color: '#1e293b' },
    topProductSold: { fontSize: 12, color: '#94a3b8' },
    topProductPrice: { fontSize: 14, fontWeight: '800', color: '#4f46e5' },
});
