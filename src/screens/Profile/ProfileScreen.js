import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
    Dimensions,
    Image,
    Platform,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    StatusBar
} from 'react-native';
import { Text } from 'react-native-paper';
import api from '../../services/api';

const { width } = Dimensions.get('window');

export default function ProfileScreen({ navigation }) {
    const [user, setUser] = useState({});
    const [orderCounts, setOrderCounts] = useState({ WAIT_CONFIRM: 0, WAIT_PICKUP: 0, SHIPPING: 0, REVIEW: 0 });
    const [refreshing, setRefreshing] = useState(false);
    const [wallet, setWallet] = useState({ points: 0, coupons: [] });

    const loadData = async () => {
        try {
            const [profileRes, ordersRes, walletRes] = await Promise.all([ 
                api.get('/profile').catch(()=>({data:{}})), 
                api.get('/orders').catch(()=>({data:[]})),
                api.get('/users/wallet').catch(()=>({data:{}}))
            ]);
            setUser(profileRes.data || {});
            setWallet(walletRes.data || { points: 0, coupons: [] });
            
            const orders = ordersRes.data || [];
            const counts = { WAIT_CONFIRM: 0, WAIT_PICKUP: 0, SHIPPING: 0, REVIEW: 0 };
            orders.forEach(o => {
                if (o.status === 'NEW') counts.WAIT_CONFIRM++;
                else if (o.status === 'CONFIRMED' || o.status === 'PREPARING') counts.WAIT_PICKUP++;
                else if (o.status === 'SHIPPING') counts.SHIPPING++;
                else if (o.status === 'DELIVERED' && o.OrderItems?.some(oi => !oi.isRated)) counts.REVIEW++;
            });
            setOrderCounts(counts);
        } catch (e) {}
    };

    useFocusEffect(useCallback(() => { loadData(); }, []));

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    }, []);

    const logout = () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] });

    const TrackerItem = ({ icon, label, badge, onPress }) => (
        <TouchableOpacity style={styles.trackerItem} onPress={onPress}>
            <View style={styles.trackerIconBox}>
                <Ionicons name={icon} size={24} color="#4f46e5" />
                {badge > 0 && (
                    <View style={styles.trackerBadge}><Text style={styles.trackerBadgeText}>{badge}</Text></View>
                )}
            </View>
            <Text style={styles.trackerLabel}>{label}</Text>
        </TouchableOpacity>
    );

    const ListItem = ({ icon, color, label, rightText, onPress, isLast }) => (
        <TouchableOpacity style={styles.listItem} onPress={onPress}>
            <View style={[styles.listIconBox, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <Text style={styles.listLabel}>{label}</Text>
            {rightText && <Text style={styles.listRightText}>{rightText}</Text>}
            <Ionicons name="chevron-forward" size={18} color="#cbd5e1" />
            {!isLast && <View style={styles.listDivider} />}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#4f46e5" />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4f46e5']} />}
                contentContainerStyle={{ paddingBottom: 60 }}
            >
                {/* Massive Indigo Header */}
                <View style={styles.headerBg}>
                    <SafeAreaView>
                        <View style={styles.userInfoRow}>
                            <View style={styles.avatarGlow}>
                                <Image 
                                    source={{ uri: user.avatar || 'https://i.pravatar.cc/300' }} 
                                    style={styles.avatar} 
                                />
                            </View>
                            <View style={styles.userTextContent}>
                                <Text style={styles.userName}>{user.name || 'Khách'}</Text>
                                <View style={styles.badgeRow}>
                                    <View style={styles.memberBadge}>
                                        <Ionicons name="star" size={12} color="#f59e0b" />
                                        <Text style={styles.memberBadgeText}>Thành viên Vàng</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </SafeAreaView>
                </View>

                <View style={styles.scrollContent}>
                    {/* Tracker Card overlapping the header */}
                    <View style={styles.trackerCard}>
                    <View style={styles.trackerHeader}>
                        <Text style={styles.trackerTitle}>Đơn hàng của tôi</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Orders')}><Text style={styles.trackerSeeAll}>Lịch sử →</Text></TouchableOpacity>
                    </View>
                    <View style={styles.trackerBody}>
                        <TrackerItem icon="wallet-outline" label="Chờ xác nhận" badge={orderCounts.WAIT_CONFIRM} onPress={() => navigation.navigate('Orders', { initialTab: 'WAIT_CONFIRM' })} />
                        <TrackerItem icon="cube-outline" label="Chờ lấy hàng" badge={orderCounts.WAIT_PICKUP} onPress={() => navigation.navigate('Orders', { initialTab: 'WAIT_PICKUP' })} />
                        <TrackerItem icon="car-outline" label="Đang giao" badge={orderCounts.SHIPPING} onPress={() => navigation.navigate('Orders', { initialTab: 'SHIPPING' })} />
                        <TrackerItem icon="star-outline" label="Đánh giá" badge={orderCounts.REVIEW} onPress={() => navigation.navigate('Orders', { initialTab: 'REVIEW' })} />
                    </View>
                </View>

                {/* Wallet & Points */}
                <View style={styles.pointsCard}>
                    <TouchableOpacity style={styles.pointItem} onPress={() => {}}>
                        <Text style={styles.pointLabel}>Ví NovaPay</Text>
                        <Text style={styles.pointValue}>0đ</Text>
                    </TouchableOpacity>
                    <View style={styles.pointDivider} />
                    <TouchableOpacity style={styles.pointItem} onPress={() => {}}>
                        <Text style={styles.pointLabel}>Nova Xu</Text>
                        <Text style={[styles.pointValue, { color: '#f59e0b' }]}>0</Text>
                    </TouchableOpacity>
                    <View style={styles.pointDivider} />
                    <TouchableOpacity style={styles.pointItem} onPress={() => navigation.navigate('Wallet')}>
                        <Text style={styles.pointLabel}>Voucher</Text>
                        <Text style={[styles.pointValue, { color: '#ef4444' }]}>{(wallet.coupons || []).length}</Text>
                    </TouchableOpacity>
                </View>

                {/* Settings List (iOS Style) */}
                <Text style={styles.groupTitle}>Tiện ích</Text>
                <View style={styles.listGroup}>
                    <ListItem icon="heart" color="#ef4444" label="Sản phẩm yêu thích" onPress={() => navigation.navigate('Favorites')} />
                    <ListItem icon="time" color="#3b82f6" label="Sản phẩm đã xem" onPress={() => navigation.navigate('ViewedProducts')} />
                    <ListItem icon="pie-chart" color="#f59e0b" label="Thống kê chi tiêu" onPress={() => navigation.navigate('OrderStats')} isLast />
                </View>

                <Text style={styles.groupTitle}>Tài khoản</Text>
                <View style={styles.listGroup}>
                    <ListItem icon="person" color="#8b5cf6" label="Thông tin cá nhân" onPress={() => navigation.navigate('EditProfile')} />
                    <ListItem icon="location" color="#10b981" label="Sổ địa chỉ" />
                    <ListItem icon="shield-checkmark" color="#64748b" label="Bảo mật & Mật khẩu" isLast />
                </View>

                <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                    <Text style={styles.logoutBtnText}>Đăng xuất</Text>
                </TouchableOpacity>

                <View style={{ height: 60 }} />
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    headerBg: {
        backgroundColor: '#4f46e5',
        paddingBottom: 80, // Extra padding to let card overlap
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    userInfoRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 60 : 20, marginBottom: 20 },
    avatarGlow: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', padding: 3, elevation: 8, shadowColor: '#000', shadowOffset: {width:0,height:4}, shadowOpacity: 0.2, shadowRadius: 8 },
    avatar: { width: '100%', height: '100%', borderRadius: 33 },
    userTextContent: { marginLeft: 16, flex: 1 },
    userName: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 6 },
    badgeRow: { flexDirection: 'row' },
    memberBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    memberBadgeText: { fontSize: 12, color: '#fff', fontWeight: '600', marginLeft: 4 },
    
    scrollContent: { paddingHorizontal: 20, marginTop: -30 }, // Overlaps the header
    
    trackerCard: { backgroundColor: '#fff', borderRadius: 24, padding: 20, elevation: 8, shadowColor: '#000', shadowOffset: {width:0,height:8}, shadowOpacity: 0.08, shadowRadius: 16, marginBottom: 16 },
    trackerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 16 },
    trackerTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
    trackerSeeAll: { fontSize: 13, color: '#4f46e5', fontWeight: '600' },
    trackerBody: { flexDirection: 'row', justifyContent: 'space-between' },
    trackerItem: { alignItems: 'center', width: width/4 - 20 },
    trackerIconBox: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    trackerBadge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#ef4444', minWidth: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
    trackerBadgeText: { fontSize: 10, color: '#fff', fontWeight: 'bold' },
    trackerLabel: { fontSize: 12, color: '#4b5563', textAlign: 'center', fontWeight: '500' },

    pointsCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, paddingVertical: 16, marginBottom: 24, elevation: 2, shadowColor: '#000', shadowOffset: {width:0,height:4}, shadowOpacity: 0.03, shadowRadius: 8 },
    pointItem: { flex: 1, alignItems: 'center' },
    pointLabel: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
    pointValue: { fontSize: 16, fontWeight: '800', color: '#4f46e5' },
    pointDivider: { width: 1, backgroundColor: '#f1f5f9', marginVertical: 4 },

    groupTitle: { fontSize: 13, fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: 1, marginLeft: 8, marginBottom: 8 },
    listGroup: { backgroundColor: '#fff', borderRadius: 20, marginBottom: 24, paddingHorizontal: 16 },
    listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, position: 'relative' },
    listIconBox: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
    listLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111827' },
    listRightText: { fontSize: 14, color: '#9ca3af', marginRight: 8 },
    listDivider: { position: 'absolute', bottom: 0, left: 48, right: -16, height: StyleSheet.hairlineWidth, backgroundColor: '#f1f5f9' },

    logoutBtn: { backgroundColor: '#fff', borderRadius: 16, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: '#fef2f2' },
    logoutBtnText: { color: '#ef4444', fontSize: 16, fontWeight: '700' },
});
