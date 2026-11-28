import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Dimensions, Platform, SafeAreaView, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';

const { width } = Dimensions.get('window');

export default function OrderStatsScreen({ navigation }) {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const res = await api.get('/orders/statistics');
                const raw = res.data || {};
                const mappedStats = {
                    totalAmount: (raw.totalPending || 0) + (raw.totalShipping || 0) + (raw.totalDelivered || 0),
                    summary: {
                        PENDING: { total: raw.totalPending || 0, count: raw.countPending || 0 },
                        SHIPPING: { total: raw.totalShipping || 0, count: raw.countShipping || 0 },
                        DELIVERED: { total: raw.totalDelivered || 0, count: raw.countDelivered || 0 }
                    }
                };
                setStats(mappedStats);
            } catch (e) {
                console.log('Load order statistics error:', e);
            } finally {
                setLoading(false);
            }
        };
        const unsubscribe = navigation.addListener('focus', load);
        return unsubscribe;
    }, [navigation]);

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.center}>
                    <ActivityIndicator animating color="#4f46e5" size="large" />
                </View>
            </SafeAreaView>
        );
    }

    if (!stats || !stats.summary) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.center}>
                    <Text style={{ color: '#94a3b8' }}>Không thể tải dữ liệu thống kê.</Text>
                </View>
            </SafeAreaView>
        );
    }

    const { summary, totalAmount } = stats;

    const renderStatCard = (title, data, icon, color) => (
        <View style={styles.statCard}>
            <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={28} color={color} />
            </View>
            <View style={styles.textContainer}>
                <Text style={styles.statTitle}>{title}</Text>
                <Text style={[styles.statValue, { color }]}>{data.total.toLocaleString()} ₫</Text>
                <Text style={styles.statSub}>{data.count} đơn hàng</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Thống Kê Dòng Tiền</Text>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <LinearGradient
                    colors={['#6366f1', '#4338ca']}
                    style={styles.totalBox}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <Text style={styles.totalLabel}>Tổng Tài Sản Đơn Hàng</Text>
                    <Text style={styles.totalValue}>{totalAmount.toLocaleString()} ₫</Text>
                </LinearGradient>

                <Text style={styles.sectionTitle}>Chi tiết theo trạng thái</Text>

                {renderStatCard("Chờ xác nhận & Đang chuẩn bị", summary.PENDING, "time", "#f59e0b")}
                {renderStatCard("Đang giao hàng", summary.SHIPPING, "car", "#3b82f6")}
                {renderStatCard("Đã giao thành công", summary.DELIVERED, "checkmark-circle", "#10b981")}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: '#f8fafc' 
    },
    center: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center' 
    },
    header: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        backgroundColor: '#f8fafc', 
        paddingHorizontal: 12, 
        paddingTop: Platform.OS === 'android' ? 40 : 12, 
        paddingBottom: 16 
    },
    backBtn: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: { 
        fontSize: 18, 
        fontWeight: '700', 
        color: '#1e293b' 
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },
    totalBox: { 
        padding: 24, 
        borderRadius: 24, 
        alignItems: 'center', 
        justifyContent: 'center',
        marginBottom: 32, 
        elevation: 6,
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
    },
    totalLabel: { 
        color: '#e0e7ff', 
        fontSize: 14, 
        fontWeight: '600', 
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    totalValue: { 
        color: '#ffffff', 
        fontSize: 34, 
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    sectionTitle: { 
        fontSize: 17, 
        fontWeight: '700', 
        color: '#334155', 
        marginBottom: 16 
    },
    statCard: { 
        flexDirection: 'row', 
        alignItems: 'center',
        backgroundColor: '#fff', 
        borderRadius: 20, 
        padding: 16,
        marginBottom: 16, 
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
    },
    iconBox: { 
        width: 56, 
        height: 56, 
        borderRadius: 28, 
        alignItems: 'center', 
        justifyContent: 'center', 
        marginRight: 16 
    },
    textContainer: { 
        flex: 1 
    },
    statTitle: { 
        fontSize: 15, 
        color: '#475569', 
        fontWeight: '600', 
        marginBottom: 4 
    },
    statValue: { 
        fontSize: 18, 
        fontWeight: 'bold' 
    },
    statSub: { 
        fontSize: 13, 
        color: '#94a3b8', 
        marginTop: 4,
        fontWeight: '500',
    }
});
