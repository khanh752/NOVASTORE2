import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState, useCallback } from 'react';
import {
    Dimensions,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    Text,
    SafeAreaView
} from 'react-native';
import { ActivityIndicator, Badge } from 'react-native-paper';
import api from '../../services/api';
import { disconnectSocket, initSocket } from '../../services/socket';

const { width } = Dimensions.get('window');
// Fix layout 1 cột: (Tổng width - 40px paddingHorizontal - 16px gap) / 2
const ITEM_WIDTH = (width - 56) / 2;

export default function HomeScreen({ navigation }) {
    const [products, setProducts] = useState([]);
    const [bestSelling, setBestSelling] = useState([]);
    const [discountProducts, setDiscountProducts] = useState([]);
    const [loadingMain, setLoadingMain] = useState(true);
    const [loadingBest, setLoadingBest] = useState(true);
    const [loadingDiscount, setLoadingDiscount] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [unreadNotifCount, setUnreadNotifCount] = useState(0);
    const PAGE_SIZE = 10;

    const fetchInitial = async () => {
        try {
            const [bestRes, discountRes] = await Promise.all([
                api.get('/products/best-selling?limit=10').catch(() => ({ data: [] })),
                api.get('/products/by-discount?limit=20').catch(() => ({ data: [] })),
            ]);
            setBestSelling(Array.isArray(bestRes.data) ? bestRes.data : []);
            setDiscountProducts(Array.isArray(discountRes.data) ? discountRes.data : []);
        } catch (e) {
            console.log('Home initial load error:', e);
        } finally {
            setLoadingBest(false);
            setLoadingDiscount(false);
            setRefreshing(false);
        }
    };

    useEffect(() => { fetchInitial(); }, []);

    const fetchProducts = async (pageToLoad = 1, append = false) => {
        if (append) setLoadingMore(true); else setLoadingMain(true);
        try {
            const res = await api.get(`/products?page=${pageToLoad}&limit=${PAGE_SIZE}`);
            const payload = res.data;
            const items = Array.isArray(payload) ? payload : payload.items || [];
            const more = Array.isArray(payload) ? false : !!payload.hasMore;
            setProducts(prev => (append ? [...prev, ...items] : items));
            setHasMore(more);
            setPage(pageToLoad);
        } catch (e) {
            console.log('Home products load error:', e);
        } finally {
            setLoadingMain(false);
            setLoadingMore(false);
        }
    };

    useEffect(() => { fetchProducts(1, false); }, []);

    useFocusEffect(
        useCallback(() => {
            const loadUnreadCount = async () => {
                try {
                    const res = await api.get('/notifications');
                    setUnreadNotifCount((res.data || []).filter(n => !n.isRead).length);
                } catch (e) {}
            };
            loadUnreadCount();

            const setupSocket = async () => {
                try {
                    const profRes = await api.get('/profile');
                    if (profRes.data?.username) {
                        const socket = initSocket(profRes.data.username);
                        socket.on('new_notification', () => setUnreadNotifCount(prev => prev + 1));
                    }
                } catch (e) {}
            };
            setupSocket();
            return () => disconnectSocket();
        }, [])
    );

    const onRefresh = () => {
        setRefreshing(true);
        fetchInitial();
        fetchProducts(1, false);
    };

    const handleLoadMore = () => {
        if (!hasMore || loadingMore || loadingMain) return;
        fetchProducts(page + 1, true);
    };

    const renderProductCard = (item, type = 'grid') => {
        const isBest = type === 'best';
        return (
            <TouchableOpacity
                key={item.id}
                style={[styles.productCard, isBest ? styles.productCardBest : styles.productCardGrid]}
                onPress={() => navigation.navigate('ProductDetail', { id: item.id })}
                activeOpacity={0.9}
            >
                <View style={styles.cardInner}>
                    <View style={styles.imageBox}>
                        <Image source={{ uri: item.image }} style={styles.productImage} contentFit="contain" />
                        {item.discountPercent > 0 && (
                            <View style={styles.discountBadge}>
                                <Text style={styles.discountText}>-{item.discountPercent}%</Text>
                            </View>
                        )}
                    </View>
                    <View style={styles.infoBox}>
                        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                        <Text style={styles.productPrice}>{(item.price || 0).toLocaleString()} ₫</Text>
                        <View style={styles.cardFooter}>
                            <View style={styles.ratingBox}>
                                <Ionicons name="star" size={12} color="#f59e0b" />
                                <Text style={styles.ratingText}>5.0</Text>
                            </View>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.glassHeader}>
                <View style={styles.headerTop}>
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="location" size={12} color="#6b7280" />
                            <Text style={styles.greetingText}> Giao tới: TP. Hồ Chí Minh</Text>
                        </View>
                        <Text style={styles.brandTitle}>NovaStore</Text>
                    </View>
                    <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.bellBtn}>
                        <Ionicons name="notifications-outline" size={24} color="#111827" />
                        {unreadNotifCount > 0 && (
                            <View style={styles.bellDot}><Text style={styles.bellDotText}>{unreadNotifCount}</Text></View>
                        )}
                    </TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.searchPill} onPress={() => navigation.navigate('SearchProducts')} activeOpacity={0.9}>
                    <Ionicons name="search" size={20} color="#6b7280" />
                    <Text style={styles.searchText}>Tìm kiếm iPhone, Macbook...</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4f46e5']} />}
                onScroll={({ nativeEvent }) => {
                    if (nativeEvent.layoutMeasurement.height + nativeEvent.contentOffset.y >= nativeEvent.contentSize.height - 100) {
                        handleLoadMore();
                    }
                }}
                scrollEventThrottle={200}
                contentContainerStyle={{ paddingTop: 10, paddingBottom: 100 }}
            >
                {/* Hero Banner */}
                <View style={styles.heroWrapper}>
                    <LinearGradient colors={['#4f46e5', '#9333ea']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroBanner}>
                        <View style={styles.heroContent}>
                            <Text style={styles.heroTag}>Siêu Phẩm Mới</Text>
                            <Text style={styles.heroTitle}>iPhone 15 Pro Max</Text>
                            <Text style={styles.heroSub}>Titanium tuyệt đẹp. Bền bỉ.</Text>
                            <TouchableOpacity style={styles.heroBtn}>
                                <Text style={styles.heroBtnText}>Mua ngay</Text>
                            </TouchableOpacity>
                        </View>
                        <Image source={{ uri: 'https://cdn.hoanghamobile.com/i/productlist/ts/Uploads/2023/09/13/iphone-15-pro-max-natural-titanium-pure-back-iphone-15-pro-max-natural-titanium-pure-front-2up-screen-usen.png' }} style={styles.heroImage} contentFit="contain" />
                    </LinearGradient>
                </View>

                {/* Best Sellers */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, { backgroundColor: '#eff6ff', padding: 12, borderRadius: 16, marginHorizontal: 20 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="flame" size={24} color="#3b82f6" />
                            <Text style={[styles.sectionTitle, { color: '#3b82f6', marginLeft: 4 }]}>Bán Chạy Nhất</Text>
                        </View>
                    </View>
                    {loadingBest ? <ActivityIndicator color="#4f46e5" /> : (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                            {bestSelling.map(item => renderProductCard(item, 'best'))}
                        </ScrollView>
                    )}
                </View>

                {/* Discounted / Siêu Sale Khôi phục lại */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, { backgroundColor: '#fef2f2', padding: 12, borderRadius: 16, marginHorizontal: 20 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="flash" size={24} color="#ef4444" />
                            <Text style={[styles.sectionTitle, { color: '#ef4444', marginLeft: 4 }]}>Giảm Giá Sốc</Text>
                        </View>
                        <Text style={styles.seeAll}>Giảm tới 50%</Text>
                    </View>
                    {loadingDiscount ? <ActivityIndicator color="#ef4444" style={{ marginTop: 20 }} /> : (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.hScroll, { marginTop: 16 }]}>
                            {discountProducts.map(item => renderProductCard(item, 'best'))}
                        </ScrollView>
                    )}
                </View>

                {/* Main Products */}
                <View style={styles.section}>
                    <View style={[styles.sectionHeader, { backgroundColor: '#f5f3ff', padding: 12, borderRadius: 16, marginHorizontal: 20 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Ionicons name="sparkles" size={24} color="#8b5cf6" />
                            <Text style={[styles.sectionTitle, { color: '#8b5cf6', marginLeft: 4 }]}>Dành Cho Bạn</Text>
                        </View>
                    </View>
                    {loadingMain ? <ActivityIndicator color="#4f46e5" /> : (
                        <View style={styles.grid}>
                            {products.map(item => renderProductCard(item, 'grid'))}
                        </View>
                    )}
                    {loadingMore && <ActivityIndicator color="#4f46e5" style={{ marginTop: 20 }} />}
                </View>

            </ScrollView>

            {/* Chat FAB */}
            <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('Chat')} activeOpacity={0.9}>
                <Ionicons name="chatbubbles" size={24} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    glassHeader: {
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 10 : 40,
        paddingBottom: 16,
        backgroundColor: 'rgba(248, 250, 252, 0.95)',
        zIndex: 10,
    },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    greetingText: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
    brandTitle: { fontSize: 24, fontWeight: '800', color: '#111827', letterSpacing: -0.5 },
    bellBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.05, shadowRadius: 8 },
    bellDot: { position: 'absolute', top: 10, right: 10, backgroundColor: '#ef4444', minWidth: 14, height: 14, borderRadius: 7, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#fff' },
    bellDotText: { fontSize: 8, color: '#fff', fontWeight: 'bold' },
    searchPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', height: 50, borderRadius: 25, paddingHorizontal: 20, borderWidth: 1, borderColor: '#e2e8f0', elevation: 3, shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity: 0.05, shadowRadius: 10 },
    searchText: { marginLeft: 12, fontSize: 14, color: '#9ca3af', fontWeight: '500' },
    
    heroWrapper: { paddingHorizontal: 20, marginBottom: 24 },
    heroBanner: { borderRadius: 28, padding: 24, height: 180, flexDirection: 'row', overflow: 'hidden', elevation: 8, shadowColor: '#4f46e5', shadowOffset: {width:0, height:10}, shadowOpacity: 0.3, shadowRadius: 20 },
    heroContent: { flex: 1, justifyContent: 'center', zIndex: 2 },
    heroTag: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
    heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginBottom: 4 },
    heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginBottom: 16 },
    heroBtn: { backgroundColor: '#fff', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, alignSelf: 'flex-start' },
    heroBtnText: { color: '#4f46e5', fontWeight: '700', fontSize: 13 },
    heroImage: { position: 'absolute', right: -20, bottom: -20, width: 160, height: 180, transform: [{rotate: '-10deg'}] },

    section: { marginBottom: 30 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 16 },
    sectionTitle: { fontSize: 19, fontWeight: '800', color: '#111827' },
    seeAll: { fontSize: 14, color: '#4f46e5', fontWeight: '600' },

    hScroll: { paddingHorizontal: 20, gap: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 16, justifyContent: 'space-between' },

    productCard: { backgroundColor: '#fff', borderRadius: 24, elevation: 4, shadowColor: '#000', shadowOffset: {width:0, height:6}, shadowOpacity: 0.05, shadowRadius: 12 },
    productCardBest: { width: 160 },
    productCardGrid: { width: ITEM_WIDTH },
    cardInner: { padding: 12 },
    imageBox: { width: '100%', height: 120, borderRadius: 16, marginBottom: 12, justifyContent: 'center', alignItems: 'center' },
    productImage: { width: '100%', height: '100%' }, // Image full width & height
    discountBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: '#ef4444', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
    discountText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
    infoBox: { gap: 4 },
    productName: { fontSize: 13, fontWeight: '600', color: '#374151', height: 36, lineHeight: 18 },
    productPrice: { fontSize: 15, fontWeight: '800', color: '#4f46e5' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
    ratingBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    ratingText: { fontSize: 12, color: '#6b7280', fontWeight: '500' },
    addBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#111827', justifyContent: 'center', alignItems: 'center' },

    fab: { position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#4f46e5', justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: '#4f46e5', shadowOffset: {width:0, height:8}, shadowOpacity: 0.3, shadowRadius: 16 },
});
