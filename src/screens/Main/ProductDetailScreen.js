import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useState } from 'react';
import { Animated, Dimensions, FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ActivityIndicator, Badge, Button, Text } from 'react-native-paper';
import { getProductSpecs } from '../../data/productSpecs';
import api from '../../services/api';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen({ route, navigation }) {
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [reviews, setReviews] = useState([]);
    const [similarProducts, setSimilarProducts] = useState([]);
    const [isFavorite, setIsFavorite] = useState(false);
    const [selectedVariant, setSelectedVariant] = useState(null);

    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const toastOpacity = React.useRef(new Animated.Value(0)).current;

    const showToast = (msg) => {
        setToastMessage(msg);
        setToastVisible(true);
        Animated.sequence([
            Animated.timing(toastOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
            Animated.delay(1800),
            Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]).start(() => setToastVisible(false));
    };

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                setError(false);
                const productId = route.params.id;

                await api.post(`/products/${productId}/view`).catch(e => console.log(e));

                const res = await api.get(`/products/${productId}`);
                const productData = res.data;
                setProduct(productData);

                if (productData.Variants && productData.Variants.length > 0) {
                    setSelectedVariant(productData.Variants[0]);
                }

                const [favRes, revRes, simRes] = await Promise.all([
                    api.get(`/favorites/check/${productId}`).catch(() => ({ data: { isFavorite: false } })),
                    api.get(`/products/${productId}/reviews`).catch(() => ({ data: [] })),
                    api.get(`/products/${productId}/similar`).catch(() => ({ data: [] }))
                ]);

                setIsFavorite(favRes.data?.isFavorite || false);
                setReviews(revRes.data || []);
                setSimilarProducts(simRes.data || []);
            } catch (e) {
                console.log('Product detail error:', e);
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [route.params.id]);

    const toggleFavorite = async () => {
        try {
            const res = await api.post('/favorites/toggle', { productId: product.id });
            setIsFavorite(res.data.isFavorite);
        } catch (error) {
            console.log("Lỗi khi thêm yêu thích:", error);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#4f46e5" />
                <Text style={{ marginTop: 16, color: '#64748b', fontSize: 14, fontWeight: '500' }}>Đang tìm kiếm thông tin...</Text>
            </View>
        );
    }

    if (error || !product) {
        return (
            <View style={{ flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', padding: 32 }}>
                <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
                    <MaterialCommunityIcons name="package-variant-remove" size={64} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 22, fontWeight: 'bold', color: '#111827', textAlign: 'center' }}>
                    Sản phẩm không còn tồn tại
                </Text>
                <Text style={{ fontSize: 15, color: '#64748b', marginTop: 12, textAlign: 'center', lineHeight: 24 }}>
                    Rất tiếc, sản phẩm này đã được gỡ bỏ khỏi hệ thống hoặc đã ngừng kinh doanh. Quý khách vui lòng tham khảo các dòng sản phẩm mới nhất của NovaStore.
                </Text>
                <Button 
                    mode="contained" 
                    onPress={() => navigation.goBack()}
                    style={{ marginTop: 40, backgroundColor: '#4f46e5', borderRadius: 24, width: '100%', elevation: 0 }}
                    contentStyle={{ paddingVertical: 8 }}
                    labelStyle={{ fontSize: 16, fontWeight: 'bold' }}
                >
                    Quay lại cửa hàng
                </Button>
            </View>
        );
    }
    
    let specs = [];
    if (product.specs) {
        specs = product.specs.split('\n').map(line => {
            const parts = line.split(':');
            if (parts.length >= 2) {
                const label = parts[0].trim();
                const value = parts.slice(1).join(':').trim();
                return { label, value };
            }
            return { label: line.trim(), value: '' };
        }).filter(s => s.label);
    } else {
        specs = getProductSpecs(product.name);
    }

    const discount = product.discountPercent || 0;
    const sold = product.soldQuantity || 0;
    const reviewCount = product.reviewCount || reviews.length;

    const variants = product.Variants || [];
    const ramOptions = [...new Set(variants.map(v => v.ram))].filter(Boolean);
    const romOptions = [...new Set(variants.map(v => v.rom))].filter(Boolean);
    const colorOptions = [...new Set(variants.map(v => v.color))].filter(Boolean);

    const activePrice = selectedVariant ? selectedVariant.price : product.price;
    const oldPrice = activePrice / (1 - discount / 100);

    const renderSimilarItem = ({ item }) => (
        <TouchableOpacity
            style={styles.similarCard}
            onPress={() => navigation.push('ProductDetail', { id: item.id })}
        >
            <View style={styles.similarImgBox}>
                <Image source={{ uri: item.image }} style={styles.similarImage} contentFit="contain" />
            </View>
            <Text style={styles.similarName} numberOfLines={2}>{item.name}</Text>
            <Text style={styles.similarPrice}>{(item.price || 0).toLocaleString()} ₫</Text>
        </TouchableOpacity>
    );

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="#111827" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>Thông tin sản phẩm</Text>
                <View style={styles.headerIcons}>
                    <TouchableOpacity style={styles.headerBtn}>
                        <Ionicons name="share-social-outline" size={24} color="#111827" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerBtn} onPress={toggleFavorite}>
                        <Ionicons
                            name={isFavorite ? "heart" : "heart-outline"}
                            size={24}
                            color={isFavorite ? "#ef4444" : "#111827"}
                        />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* Hình ảnh chính */}
                <View style={styles.imageWrapper}>
                    <Image source={{ uri: product.image }} style={styles.mainImage} contentFit="contain" />
                </View>

                {/* Thông tin cơ bản */}
                <View style={styles.infoCard}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <View style={styles.ratingRow}>
                        <View style={styles.ratingStars}>
                            {[1, 2, 3, 4, 5].map(s => <Ionicons key={s} name="star" size={14} color="#f59e0b" />)}
                        </View>
                        <Text style={styles.ratingCount}> {reviewCount} đánh giá</Text>
                        <Text style={styles.soldText}> • Đã bán {sold.toLocaleString()}</Text>
                    </View>

                    <View style={styles.priceContainer}>
                        <Text style={styles.priceText}>{(activePrice || 0).toLocaleString()} ₫</Text>
                        {discount > 0 && (
                            <>
                                <Text style={styles.oldPriceText}>{(oldPrice || 0).toLocaleString()} ₫</Text>
                                <View style={styles.discountBadge}>
                                    <Text style={styles.discountBadgeText}>-{discount}%</Text>
                                </View>
                            </>
                        )}
                    </View>
                </View>

                {/* Biến thể */}
                {variants.length > 0 && (
                    <View style={styles.section}>
                        {ramOptions.length > 0 && (
                            <View style={styles.optContainer}>
                                <Text style={styles.optTitle}>RAM</Text>
                                <View style={styles.chipRow}>
                                    {ramOptions.map(ram => (
                                        <TouchableOpacity 
                                            key={ram} 
                                            style={[styles.chip, selectedVariant?.ram === ram && styles.chipActive]}
                                            onPress={() => {
                                                const found = variants.find(v => v.ram === ram && (v.rom === selectedVariant?.rom || true));
                                                if (found) setSelectedVariant(found);
                                            }}
                                        >
                                            <Text style={[styles.chipText, selectedVariant?.ram === ram && styles.chipTextActive]}>{ram}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        {romOptions.length > 0 && (
                            <View style={styles.optContainer}>
                                <Text style={styles.optTitle}>Lưu trữ (ROM)</Text>
                                <View style={styles.chipRow}>
                                    {romOptions.map(rom => (
                                        <TouchableOpacity 
                                            key={rom} 
                                            style={[styles.chip, selectedVariant?.rom === rom && styles.chipActive]}
                                            onPress={() => {
                                                const found = variants.find(v => v.rom === rom && (v.ram === selectedVariant?.ram || true));
                                                if (found) setSelectedVariant(found);
                                            }}
                                        >
                                            <Text style={[styles.chipText, selectedVariant?.rom === rom && styles.chipTextActive]}>{rom}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}

                        {colorOptions.length > 1 && (
                             <View style={styles.optContainer}>
                                <Text style={styles.optTitle}>Màu sắc</Text>
                                <View style={styles.chipRow}>
                                    {colorOptions.map(color => (
                                        <TouchableOpacity 
                                            key={color} 
                                            style={[styles.chip, selectedVariant?.color === color && styles.chipActive]}
                                            onPress={() => {
                                                const found = variants.find(v => v.color === color && v.ram === selectedVariant?.ram && v.rom === selectedVariant?.rom);
                                                if (found) setSelectedVariant(found);
                                            }}
                                        >
                                            <Text style={[styles.chipText, selectedVariant?.color === color && styles.chipTextActive]}>{color}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        )}
                    </View>
                )}

                {/* Khuyến mãi */}
                <View style={styles.section}>
                    <View style={styles.promoCard}>
                        <View style={styles.promoHeader}>
                            <View style={styles.promoIconBg}>
                                <MaterialCommunityIcons name="gift-outline" size={20} color="#8b5cf6" />
                            </View>
                            <Text style={styles.promoTitle}>Ưu đãi dành cho bạn</Text>
                        </View>
                        <View style={styles.promoItemRow}>
                            <View style={styles.promoDot} />
                            <Text style={styles.promoItemText}>Giảm thêm đến 5% tối đa 500.000đ khi thanh toán qua ứng dụng Momo.</Text>
                        </View>
                        <View style={styles.promoItemRow}>
                            <View style={styles.promoDot} />
                            <Text style={styles.promoItemText}>Mở thẻ tín dụng VIB nhận E-voucher đến 600K.</Text>
                        </View>
                        <View style={styles.promoItemRow}>
                            <View style={styles.promoDot} />
                            <Text style={styles.promoItemText}>Trợ giá thu cũ đổi mới lên đến 2.000.000đ.</Text>
                        </View>
                    </View>
                </View>

                {/* Cam kết */}
                <View style={styles.section}>
                    <View style={styles.commitCard}>
                        <Text style={styles.commitTitle}>Cam kết bán hàng</Text>
                        <View style={styles.commitGrid}>
                            <View style={styles.commitItem}>
                                <MaterialCommunityIcons name="shield-check-outline" size={24} color="#4f46e5" />
                                <Text style={styles.commitText}>Hàng chính hãng</Text>
                            </View>
                            <View style={styles.commitItem}>
                                <MaterialCommunityIcons name="truck-fast-outline" size={24} color="#4f46e5" />
                                <Text style={styles.commitText}>Giao siêu tốc</Text>
                            </View>
                            <View style={styles.commitItem}>
                                <MaterialCommunityIcons name="sync-circle" size={24} color="#4f46e5" />
                                <Text style={styles.commitText}>Lỗi 1 đổi 1</Text>
                            </View>
                            <View style={styles.commitItem}>
                                <MaterialCommunityIcons name="wallet-outline" size={24} color="#4f46e5" />
                                <Text style={styles.commitText}>Trả góp 0%</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Thông số kỹ thuật */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Thông số kỹ thuật</Text>
                    <View style={styles.specTable}>
                        {specs.map((spec, index) => (
                            <View key={index} style={styles.specRow}>
                                <Text style={styles.specLabel}>{spec.label}</Text>
                                <Text style={styles.specValue}>{spec.value}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Mô tả */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Mô tả sản phẩm</Text>
                    <Text style={styles.descriptionText}>{product.description}</Text>
                </View>

                {/* Sản phẩm tương tự */}
                {similarProducts.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Sản phẩm tương tự</Text>
                        <FlatList
                            data={similarProducts}
                            keyExtractor={item => item.id.toString()}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            renderItem={renderSimilarItem}
                            contentContainerStyle={{ paddingBottom: 8 }}
                        />
                    </View>
                )}

                {/* Đánh giá */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Đánh giá ({reviewCount})</Text>
                    <View style={styles.reviewSummaryRow}>
                        <View style={styles.reviewScoreBox}>
                            <Text style={styles.reviewScoreNum}>5.0</Text>
                            <Text style={styles.reviewScoreMax}>/5</Text>
                        </View>
                        <View style={styles.reviewStarsBox}>
                            {[1, 2, 3, 4, 5].map(s => <Ionicons key={s} name="star" size={16} color="#f59e0b" />)}
                        </View>
                    </View>

                    {reviews.length > 0 ? (
                        <View style={{ marginTop: 12 }}>
                            {reviews.slice(0, 5).map(rev => (
                                <View key={rev.id} style={styles.reviewItem}>
                                    <View style={styles.reviewerRow}>
                                        <Image source={{ uri: rev.avatar || 'https://i.pravatar.cc/100' }} style={styles.reviewerAvatar} />
                                        <View>
                                            <Text style={styles.reviewerName}>{rev.name}</Text>
                                            <View style={{ flexDirection: 'row', marginTop: 2 }}>
                                                {[1, 2, 3, 4, 5].map(s => (
                                                    <Ionicons key={s} name={s <= rev.rating ? "star" : "star-outline"} size={12} color="#f59e0b" />
                                                ))}
                                            </View>
                                        </View>
                                    </View>
                                    <Text style={styles.reviewComment}>{rev.comment}</Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyReviewBox}>
                            <Text style={styles.emptyReviewText}>Chưa có đánh giá nào.</Text>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Floating Dock Bottom Bar */}
            <View style={styles.floatingDock}>
                <TouchableOpacity style={styles.dockIconBtn}>
                    <Ionicons name="call-outline" size={20} color="#64748b" />
                    <Text style={styles.dockIconText}>Gọi</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.dockIconBtn}>
                    <Ionicons name="card-outline" size={20} color="#64748b" />
                    <Text style={styles.dockIconText}>Trả góp</Text>
                </TouchableOpacity>

                <View style={styles.dockDivider} />

                <TouchableOpacity
                    style={styles.dockAddCartBtn}
                    onPress={async () => {
                        try {
                            await api.post('/cart/add', { 
                                productId: product.id, 
                                quantity: 1, 
                                variantId: selectedVariant?.id 
                            });
                            showToast('Đã thêm vào giỏ hàng');
                        } catch (e) {
                            showToast('Không thể thêm vào giỏ hàng');
                        }
                    }}
                >
                    <Ionicons name="cart-outline" size={22} color="#4f46e5" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.dockBuyBtn}
                    onPress={async () => {
                        try {
                            await api.post('/cart/add', { 
                                productId: product.id, 
                                quantity: 1, 
                                variantId: selectedVariant?.id 
                            });
                        } catch (e) {}
                        
                        const variantName = selectedVariant ? `${selectedVariant.ram || ''} / ${selectedVariant.rom || ''}` : '';
                        const itemToBuy = {
                            productId: product.id,
                            variantId: selectedVariant?.id,
                            name: product.name,
                            variantName: variantName,
                            image: product.image,
                            price: activePrice,
                            quantity: 1,
                            lineTotal: activePrice
                        };
                        navigation.navigate('Checkout', {
                            selectedItems: [product.id],
                            checkoutItems: [itemToBuy],
                            displayTotalQuantity: 1,
                            displayTotalAmount: activePrice,
                            availablePoints: 0
                        });
                    }}
                >
                    <Text style={styles.dockBuyText}>Mua ngay</Text>
                </TouchableOpacity>
            </View>

            {/* Toast nhỏ */}
            {toastVisible && (
                <Animated.View style={[styles.toast, { opacity: toastOpacity }]}>
                    <Text style={styles.toastText}>{toastMessage}</Text>
                </Animated.View>
            )}
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingHorizontal: 8, paddingBottom: 12, backgroundColor: '#ffffff' },
    headerBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#111827' },
    headerIcons: { flexDirection: 'row', alignItems: 'center' },
    scroll: { flex: 1 },
    
    imageWrapper: { backgroundColor: '#ffffff', alignItems: 'center', paddingVertical: 20 },
    mainImage: { width: width * 0.8, height: width * 0.8 },

    infoCard: { backgroundColor: '#ffffff', paddingHorizontal: 20, paddingBottom: 24, marginBottom: 8 },
    productName: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginBottom: 12, lineHeight: 30 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    ratingStars: { flexDirection: 'row', marginRight: 4 },
    ratingCount: { fontSize: 14, color: '#4f46e5', fontWeight: '600' },
    soldText: { fontSize: 14, color: '#64748b' },
    priceContainer: { flexDirection: 'row', alignItems: 'flex-end' },
    priceText: { fontSize: 26, fontWeight: '900', color: '#4f46e5' },
    oldPriceText: { fontSize: 15, color: '#94a3b8', textDecorationLine: 'line-through', marginLeft: 12, marginBottom: 4 },
    discountBadge: { backgroundColor: '#eef2ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginLeft: 8, marginBottom: 4 },
    discountBadgeText: { color: '#4f46e5', fontWeight: '800', fontSize: 12 },

    section: { backgroundColor: '#ffffff', paddingHorizontal: 20, paddingVertical: 20, marginBottom: 8 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 16 },

    optContainer: { marginBottom: 20 },
    optTitle: { fontSize: 15, fontWeight: '700', color: '#334155', marginBottom: 12 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
    chipActive: { backgroundColor: '#eef2ff', borderColor: '#4f46e5' },
    chipText: { fontSize: 14, color: '#64748b', fontWeight: '600' },
    chipTextActive: { color: '#4f46e5', fontWeight: '700' },

    promoCard: { backgroundColor: '#f8fafc', borderRadius: 20, padding: 16 },
    promoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    promoIconBg: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f3e8ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    promoTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
    promoItemRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
    promoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#8b5cf6', marginTop: 7, marginRight: 12 },
    promoItemText: { fontSize: 14, color: '#475569', flex: 1, lineHeight: 22 },

    commitCard: { backgroundColor: '#f8fafc', borderRadius: 20, padding: 16 },
    commitTitle: { fontSize: 15, fontWeight: '800', color: '#111827', marginBottom: 16 },
    commitGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
    commitItem: { width: '47%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', padding: 12, borderRadius: 16, elevation: 2, shadowColor: '#000', shadowOffset:{width:0, height:2}, shadowOpacity: 0.05, shadowRadius: 4 },
    commitText: { fontSize: 13, color: '#334155', marginLeft: 8, fontWeight: '600', flex: 1 },

    specTable: { backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9', overflow: 'hidden' },
    specRow: { flexDirection: 'row', paddingVertical: 16, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    specLabel: { flex: 1, fontSize: 14, color: '#64748b', fontWeight: '500' },
    specValue: { flex: 1.5, fontSize: 14, color: '#111827', fontWeight: '600' },

    descriptionText: { fontSize: 15, color: '#475569', lineHeight: 26 },

    similarCard: { width: 140, marginRight: 16 },
    similarImgBox: { width: 140, height: 140, backgroundColor: '#f8fafc', borderRadius: 16, padding: 16, marginBottom: 12 },
    similarImage: { width: '100%', height: '100%' },
    similarName: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 6, lineHeight: 20 },
    similarPrice: { fontSize: 15, fontWeight: '800', color: '#4f46e5' },

    reviewSummaryRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    reviewScoreBox: { flexDirection: 'row', alignItems: 'flex-end', marginRight: 12 },
    reviewScoreNum: { fontSize: 32, fontWeight: '900', color: '#111827', lineHeight: 36 },
    reviewScoreMax: { fontSize: 16, color: '#94a3b8', fontWeight: '700', marginBottom: 4 },
    reviewStarsBox: { flexDirection: 'row', backgroundColor: '#fffbeb', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    
    reviewItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    reviewerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    reviewerAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
    reviewerName: { fontSize: 14, fontWeight: '700', color: '#111827' },
    reviewComment: { fontSize: 14, color: '#475569', lineHeight: 22, paddingLeft: 52 },
    emptyReviewBox: { padding: 24, alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 16 },
    emptyReviewText: { color: '#94a3b8', fontSize: 14, fontWeight: '500' },

    floatingDock: { position: 'absolute', bottom: Platform.OS === 'ios' ? 24 : 16, left: 16, right: 16, backgroundColor: '#ffffff', borderRadius: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 64, elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 16 },
    dockIconBtn: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, height: '100%' },
    dockIconText: { fontSize: 10, color: '#64748b', fontWeight: '600', marginTop: 4 },
    dockDivider: { width: 1, height: 32, backgroundColor: '#e2e8f0', marginHorizontal: 8 },
    dockAddCartBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#eef2ff', backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    dockBuyBtn: { flex: 1, height: 44, backgroundColor: '#4f46e5', borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    dockBuyText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },

    toast: { position: 'absolute', top: 100, alignSelf: 'center', backgroundColor: '#111827', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, elevation: 20, shadowColor: '#000', shadowOffset:{width:0, height:4}, shadowOpacity: 0.2, shadowRadius: 8 },
    toastText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
