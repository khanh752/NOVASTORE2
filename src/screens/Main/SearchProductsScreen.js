import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, TextInput as RNTextInput, StyleSheet, TouchableOpacity, View, Modal, ScrollView, Platform, StatusBar } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import api from '../../services/api';

const PAGE_SIZE = 12;

const PRICE_RANGES = [
    { label: 'Tất cả', min: null, max: null },
    { label: 'Dưới 5 triệu', min: 0, max: 5000000 },
    { label: 'Từ 5 - 10 triệu', min: 5000000, max: 10000000 },
    { label: 'Từ 10 - 20 triệu', min: 10000000, max: 20000000 },
    { label: 'Trên 20 triệu', min: 20000000, max: null },
];

export default function SearchProductsScreen({ route, navigation }) {
    const initialKeyword = route?.params?.initialKeyword || '';
    const initialCategory = route?.params?.initialCategory || 'All';
    const initialBrand = route?.params?.initialBrand || 'All';
    
    const [keyword, setKeyword] = useState(initialKeyword);
    const [debouncedKeyword, setDebouncedKeyword] = useState(initialKeyword);
    
    const [selectedCategory, setSelectedCategory] = useState(initialCategory);
    const [selectedBrand, setSelectedBrand] = useState(initialBrand);
    const [selectedPrice, setSelectedPrice] = useState(PRICE_RANGES[0]);

    const [tempCategory, setTempCategory] = useState(initialCategory);
    const [tempBrand, setTempBrand] = useState(initialBrand);
    const [tempPrice, setTempPrice] = useState(PRICE_RANGES[0]);

    const [products, setProducts] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadError, setLoadError] = useState('');

    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedKeyword(keyword.trim().replace(/\s+/g, ' '));
        }, 350);
        return () => clearTimeout(timer);
    }, [keyword]);

    useEffect(() => {
        const fetchFilters = async () => {
            try {
                const brandRes = await api.get('/brands').catch(() => ({ data: [] }));
                const CATEGORIES = ['Điện thoại', 'Laptop', 'Tablet', 'Tai nghe', 'Đồng hồ', 'Phụ kiện', 'Khác'];
                setCategories(['All', ...CATEGORIES]);
                setBrands(['All', ...(Array.isArray(brandRes.data) ? brandRes.data : [])]);
            } catch (error) {
                console.log('Error loading filter options:', error);
            }
        };
        fetchFilters();
    }, []);

    const fetchProducts = useCallback(async (pageToLoad = 1, append = false) => {
        const normalized = debouncedKeyword.trim();
        const hasCategoryFilter = selectedCategory && selectedCategory !== 'All';
        const hasBrandFilter = selectedBrand && selectedBrand !== 'All';
        const hasMinPrice = selectedPrice.min !== null;
        const hasMaxPrice = selectedPrice.max !== null;

        if (append) setLoadingMore(true);
        else setLoading(true);

        try {
            setLoadError('');
            const params = [`page=${pageToLoad}`, `limit=${PAGE_SIZE}`];
            if (normalized) params.push(`search=${encodeURIComponent(normalized)}`);
            if (hasCategoryFilter) params.push(`category=${encodeURIComponent(selectedCategory)}`);
            if (hasBrandFilter) params.push(`brand=${encodeURIComponent(selectedBrand)}`);
            if (hasMinPrice) params.push(`minPrice=${selectedPrice.min}`);
            if (hasMaxPrice) params.push(`maxPrice=${selectedPrice.max}`);
            
            const query = params.join('&');
            const res = await api.get(`/products?${query}`);
            const payload = res.data || {};
            let items = [];
            let more = false;

            if (Array.isArray(payload)) {
                items = payload;
            } else if (Array.isArray(payload.items)) {
                items = payload.items;
                more = !!payload.hasMore;
            } else if (Array.isArray(payload.rows)) {
                items = payload.rows;
                more = !!payload.hasMore;
            }

            if (!append && items.length === 0) {
                const rawParams = [];
                if (normalized) rawParams.push(`search=${encodeURIComponent(normalized)}`);
                if (hasCategoryFilter) rawParams.push(`category=${encodeURIComponent(selectedCategory)}`);
                if (hasBrandFilter) rawParams.push(`brand=${encodeURIComponent(selectedBrand)}`);
                if (hasMinPrice) rawParams.push(`minPrice=${selectedPrice.min}`);
                if (hasMaxPrice) rawParams.push(`maxPrice=${selectedPrice.max}`);
                
                const rawQuery = rawParams.length ? `?${rawParams.join('&')}` : '';
                const rawRes = await api.get(`/products${rawQuery}`);
                const rawPayload = rawRes.data || [];
                const rawItems = Array.isArray(rawPayload) ? rawPayload : (Array.isArray(rawPayload.items) ? rawPayload.items : []);
                items = rawItems.slice(0, PAGE_SIZE);
                more = rawItems.length > PAGE_SIZE;
            }

            setProducts(prev => (append ? [...prev, ...items] : items));
            setHasMore(more);
            setPage(pageToLoad);
        } catch (e) {
            setLoadError('Không thể tải dữ liệu tìm kiếm. Vui lòng thử lại.');
            if (!append) setProducts([]);
            setHasMore(false);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, [debouncedKeyword, selectedCategory, selectedBrand, selectedPrice]);

    useEffect(() => {
        fetchProducts(1, false);
    }, [fetchProducts]);

    const resultText = useMemo(() => {
        let text = debouncedKeyword ? `Kết quả cho "${debouncedKeyword}"` : 'Kết quả tìm kiếm';
        const filters = [];
        if (selectedCategory !== 'All') filters.push(selectedCategory);
        if (selectedBrand !== 'All') filters.push(selectedBrand);
        if (selectedPrice.label !== 'Tất cả') filters.push(selectedPrice.label);
        
        if (filters.length > 0) text += ` (${filters.join(' - ')})`;
        else if (!debouncedKeyword) text = 'Nhập từ khóa hoặc chọn bộ lọc';
        return text;
    }, [debouncedKeyword, selectedCategory, selectedBrand, selectedPrice]);

    const handleLoadMore = () => {
        if (loading || loadingMore || !hasMore) return;
        fetchProducts(page + 1, true);
    };

    const openFilterModal = () => {
        setTempCategory(selectedCategory);
        setTempBrand(selectedBrand);
        setTempPrice(selectedPrice);
        setIsFilterVisible(true);
    };

    const applyFilters = () => {
        setSelectedCategory(tempCategory);
        setSelectedBrand(tempBrand);
        setSelectedPrice(tempPrice);
        setIsFilterVisible(false);
    };

    const resetFilters = () => {
        setTempCategory('All');
        setTempBrand('All');
        setTempPrice(PRICE_RANGES[0]);
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('ProductDetail', { id: item.id })}
        >
            <View style={styles.imageBox}>
                <Image source={{ uri: item.image }} style={styles.image} contentFit="contain" />
            </View>
            <View style={styles.infoBox}>
                <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.meta} numberOfLines={1}>{item.brand || 'Khác'} - {item.category || 'Khác'}</Text>
                <View style={styles.priceRow}>
                    <Text style={styles.price}>{(item.price || 0).toLocaleString()}₫</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#111827" />
                </TouchableOpacity>
                <View style={styles.searchBox}>
                    <Ionicons name="search" size={20} color="#4f46e5" />
                    <RNTextInput
                        style={styles.searchInput}
                        value={keyword}
                        onChangeText={setKeyword}
                        placeholder="Bạn cần tìm gì hôm nay?"
                        placeholderTextColor="#94a3b8"
                        returnKeyType="search"
                        autoFocus={true}
                    />
                </View>
                <TouchableOpacity style={styles.filterBtn} onPress={openFilterModal}>
                    <Ionicons name="options-outline" size={24} color="#111827" />
                    {(selectedCategory !== 'All' || selectedBrand !== 'All' || selectedPrice.label !== 'Tất cả') && (
                        <View style={styles.filterBadge} />
                    )}
                </TouchableOpacity>
            </View>

            <Text style={styles.resultLabel}>{resultText}</Text>
            {!!loadError && <Text style={styles.errorText}>{loadError}</Text>}

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator animating color="#4f46e5" size="large" />
                </View>
            ) : (
                <FlatList
                    data={products}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.4}
                    ListEmptyComponent={
                        <View style={styles.center}>
                            <View style={styles.emptyIconCircle}>
                                <Ionicons name="search-outline" size={48} color="#94a3b8" />
                            </View>
                            <Text style={styles.emptyText}>Không tìm thấy sản phẩm phù hợp</Text>
                        </View>
                    }
                    ListFooterComponent={
                        loadingMore ? (
                            <View style={styles.footerLoader}>
                                <ActivityIndicator animating color="#4f46e5" />
                            </View>
                        ) : null
                    }
                />
            )}

            {/* Filter Modal */}
            <Modal visible={isFilterVisible} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={() => setIsFilterVisible(false)} style={styles.modalCloseBtn}>
                                <Ionicons name="close" size={24} color="#111827" />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>Bộ lọc sản phẩm</Text>
                            <TouchableOpacity onPress={resetFilters}>
                                <Text style={styles.modalResetText}>Đặt lại</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                            {categories.length > 1 && (
                                <>
                                    <Text style={styles.filterSectionTitle}>Danh mục</Text>
                                    <View style={styles.filterOptionsContainer}>
                                        {categories.map((cat, idx) => (
                                            <TouchableOpacity 
                                                key={`cat-${idx}`} 
                                                style={[styles.filterOption, tempCategory === cat && styles.filterOptionActive]}
                                                onPress={() => setTempCategory(cat)}
                                            >
                                                <Text style={[styles.filterOptionText, tempCategory === cat && styles.filterOptionTextActive]}>
                                                    {cat === 'All' ? 'Tất cả' : cat}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </>
                            )}

                            {brands.length > 1 && (
                                <>
                                    <Text style={styles.filterSectionTitle}>Thương hiệu</Text>
                                    <View style={styles.filterOptionsContainer}>
                                        {brands.map((brand, idx) => (
                                            <TouchableOpacity 
                                                key={`brand-${idx}`} 
                                                style={[styles.filterOption, tempBrand === brand && styles.filterOptionActive]}
                                                onPress={() => setTempBrand(brand)}
                                            >
                                                <Text style={[styles.filterOptionText, tempBrand === brand && styles.filterOptionTextActive]}>
                                                    {brand === 'All' ? 'Tất cả' : brand}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </>
                            )}

                            <Text style={styles.filterSectionTitle}>Mức giá</Text>
                            <View style={styles.filterOptionsContainer}>
                                {PRICE_RANGES.map((range, idx) => (
                                    <TouchableOpacity 
                                        key={`price-${idx}`} 
                                        style={[styles.filterOption, tempPrice.label === range.label && styles.filterOptionActive]}
                                        onPress={() => setTempPrice(range)}
                                    >
                                        <Text style={[styles.filterOptionText, tempPrice.label === range.label && styles.filterOptionTextActive]}>
                                            {range.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <View style={{height: 30}} />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                                <Text style={styles.applyBtnText}>Áp dụng bộ lọc</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    header: {
        paddingTop: Platform.OS === 'ios' ? 50 : 30,
        paddingBottom: 16,
        paddingHorizontal: 16,
        backgroundColor: '#fff',
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9'
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
    searchBox: { flex: 1, height: 48, backgroundColor: '#f1f5f9', borderRadius: 24, paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', gap: 12 },
    searchInput: { flex: 1, height: '100%', color: '#111827', fontSize: 15, fontWeight: '500' },
    filterBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
    filterBadge: { position: 'absolute', top: 10, right: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: '#4f46e5', borderWidth: 2, borderColor: '#fff' },
    
    resultLabel: { marginTop: 16, marginHorizontal: 20, color: '#64748b', fontWeight: '600', fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.5 },
    errorText: { marginTop: 8, marginHorizontal: 20, color: '#ef4444', fontSize: 13 },
    
    listContent: { padding: 16, paddingBottom: 40 },
    card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 24, padding: 12, marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: {width:0, height:6}, shadowOpacity: 0.05, shadowRadius: 12 },
    imageBox: { width: 90, height: 90, borderRadius: 16, backgroundColor: '#f1f5f9', padding: 8, justifyContent: 'center', alignItems: 'center' },
    image: { width: '100%', height: '100%' },
    infoBox: { flex: 1, marginLeft: 16, justifyContent: 'center' },
    name: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 6, lineHeight: 22 },
    meta: { fontSize: 13, color: '#64748b', marginBottom: 12 },
    priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    price: { fontSize: 17, fontWeight: '800', color: '#4f46e5' },
    addBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center' },
    
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 100 },
    emptyIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyText: { color: '#64748b', fontSize: 15, fontWeight: '500' },
    footerLoader: { paddingVertical: 20 },
    
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
    modalCloseBtn: { padding: 4, backgroundColor: '#f1f5f9', borderRadius: 20 },
    modalResetText: { fontSize: 15, color: '#4f46e5', fontWeight: '600', padding: 4 },
    modalBody: { paddingHorizontal: 24, paddingTop: 8 },
    filterSectionTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginTop: 24, marginBottom: 12 },
    filterOptionsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    filterOption: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 24, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' },
    filterOptionActive: { backgroundColor: '#eef2ff', borderColor: '#4f46e5' },
    filterOptionText: { fontSize: 14, color: '#64748b', fontWeight: '500' },
    filterOptionTextActive: { color: '#4f46e5', fontWeight: '700' },
    
    modalFooter: { padding: 24, borderTopWidth: 1, borderTopColor: '#f1f5f9', backgroundColor: '#fff', paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
    applyBtn: { backgroundColor: '#4f46e5', borderRadius: 24, paddingVertical: 16, alignItems: 'center', elevation: 2, shadowColor: '#4f46e5', shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8 },
    applyBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});
