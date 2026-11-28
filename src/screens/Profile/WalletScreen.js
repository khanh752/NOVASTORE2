import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Dimensions, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import customAlert from '../../utils/customAlert';

export default function WalletScreen({ navigation }) {
    const [points, setPoints] = useState(0);
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const res = await api.get('/users/wallet');
                setPoints(res.data?.points || 0);
                setCoupons(res.data?.coupons || []);
            } catch (e) {
                console.log('Load wallet error:', e);
            } finally {
                setLoading(false);
            }
        };
        const unsubscribe = navigation.addListener('focus', load);
        return unsubscribe;
    }, [navigation]);

    const handleGetRandomCoupon = async () => {
        try {
            const res = await api.post('/users/wallet/random-coupon');
            customAlert('Thành công', res.data.message);
            const reloadRes = await api.get('/users/wallet');
            setCoupons(reloadRes.data?.coupons || []);
        } catch (error) {
            customAlert('Lỗi', error.response?.data?.message || 'Không thể lấy voucher');
        }
    };

    if (loading) return <View style={styles.center}><ActivityIndicator animating color="#4f46e5" /></View>;

    const renderHeader = () => (
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Kho Điểm & Ưu Đãi</Text>
            <View style={{ width: 44 }} />
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            {renderHeader()}
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
                {/* VIP Membership Card */}
                <View style={styles.pointsCard}>
                    <View style={styles.cardTopRow}>
                        <Ionicons name="star" size={28} color="#fbbf24" />
                        <Text style={styles.cardType}>THẺ THÀNH VIÊN</Text>
                    </View>
                    <View style={styles.pointsWrapper}>
                        <Text style={styles.pointsValue}>{points.toLocaleString()}</Text>
                        <Text style={styles.pointsUnit}> Điểm</Text>
                    </View>
                    <Text style={styles.pointsSubtitle}>1 điểm = 1.000đ khi thanh toán</Text>
                    
                    {/* Decorative circles */}
                    <View style={styles.circleDecoration1} />
                    <View style={styles.circleDecoration2} />
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Mã giảm giá ({coupons.length})</Text>
                    <Button 
                        mode="contained" 
                        buttonColor="#8b5cf6" 
                        onPress={handleGetRandomCoupon}
                        style={styles.randomBtn}
                        labelStyle={styles.randomBtnText}
                    >
                        Săn mã
                    </Button>
                </View>

                {coupons.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <View style={styles.emptyIconBox}>
                            <Ionicons name="ticket-outline" size={40} color="#cbd5e1" />
                        </View>
                        <Text style={styles.emptyText}>Ví đang trống</Text>
                        <Text style={styles.emptySubText}>Đánh giá sản phẩm đã mua để nhận thêm mã giảm giá nhé!</Text>
                    </View>
                ) : (
                    coupons.map((coupon, index) => (
                        <View key={index} style={styles.couponCard}>
                            <View style={styles.couponLeft}>
                                <Text style={styles.discountNum}>{coupon.discountPercent}%</Text>
                                <Text style={styles.discountLabel}>GIẢM</Text>
                                {/* Cutouts */}
                                <View style={styles.cutoutTop} />
                                <View style={styles.cutoutBottom} />
                            </View>
                            <View style={styles.couponRight}>
                                <Text style={styles.couponCode}>{coupon.code}</Text>
                                <Text style={styles.couponDesc}>{coupon.description}</Text>
                                <TouchableOpacity style={styles.useBtn} onPress={() => navigation.navigate('MainApp', { screen: 'HomeTab' })}>
                                    <Text style={styles.useBtnText}>Dùng ngay</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingBottom: 16, paddingHorizontal: 12, backgroundColor: '#fff' },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
    
    pointsCard: {
        backgroundColor: '#4f46e5',
        borderRadius: 24,
        padding: 24,
        marginBottom: 24,
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
        overflow: 'hidden',
        position: 'relative'
    },
    cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    cardType: { color: '#eef2ff', fontSize: 14, fontWeight: '800', letterSpacing: 1 },
    pointsWrapper: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 },
    pointsValue: { color: '#ffffff', fontSize: 44, fontWeight: '900' },
    pointsUnit: { color: '#c7d2fe', fontSize: 18, fontWeight: '600' },
    pointsSubtitle: { color: '#a5b4fc', fontSize: 13, fontWeight: '500' },
    circleDecoration1: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.1)', top: -50, right: -20 },
    circleDecoration2: { position: 'absolute', width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -20, left: 20 },

    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
    randomBtn: { borderRadius: 20, elevation: 0 },
    randomBtnText: { fontSize: 13, fontWeight: '700' },

    emptyCard: { backgroundColor: '#fff', borderRadius: 24, padding: 32, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8 },
    emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyText: { fontSize: 18, color: '#1e293b', fontWeight: '700', marginBottom: 8 },
    emptySubText: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 22 },

    couponCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, overflow: 'hidden' },
    couponLeft: { backgroundColor: '#eef2ff', paddingVertical: 20, width: 100, justifyContent: 'center', alignItems: 'center', borderRightWidth: 2, borderRightColor: '#fff', borderStyle: 'dashed', position: 'relative' },
    cutoutTop: { position: 'absolute', top: -10, right: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f8fafc' },
    cutoutBottom: { position: 'absolute', bottom: -10, right: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: '#f8fafc' },
    discountNum: { color: '#4f46e5', fontWeight: '900', fontSize: 24 },
    discountLabel: { color: '#6366f1', fontSize: 12, fontWeight: '800', marginTop: 2 },
    couponRight: { flex: 1, padding: 16, justifyContent: 'center' },
    couponCode: { fontSize: 16, fontWeight: '800', color: '#1e293b', marginBottom: 6 },
    couponDesc: { fontSize: 13, color: '#64748b', marginBottom: 12, lineHeight: 18 },
    useBtn: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 6, backgroundColor: '#4f46e5', borderRadius: 12 },
    useBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' }
});
