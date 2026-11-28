import customAlert from '../../utils/customAlert';
import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal, ScrollView, TextInput as RNTextInput, Platform, SafeAreaView } from 'react-native';
import { ActivityIndicator, Button, Text, TextInput } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';

const CATEGORIES = ['Điện thoại', 'Laptop', 'Tablet', 'Tai nghe', 'Đồng hồ', 'Phụ kiện', 'Khác'];
const POPULAR_BRANDS = ['Apple', 'Samsung', 'Xiaomi', 'OPPO', 'Sony', 'ASUS', 'Dell', 'HP', 'Lenovo', 'Khác'];

const defaultForm = { name: '', price: '', category: 'Điện thoại', brand: 'Apple', specs: '', description: '', image: '', discountPercent: '0' };

const ProductFormModal = ({ visible, onClose, onSuccess, initialData, editMode, editId, styles }) => {
    const [form, setForm] = useState(defaultForm);
    const [saving, setSaving] = useState(false);
    const [isCustomBrand, setIsCustomBrand] = useState(false);

    useEffect(() => {
        if (visible) {
            const data = initialData || defaultForm;
            setForm(data);
            if (data.brand && !POPULAR_BRANDS.includes(data.brand)) {
                setIsCustomBrand(true);
            } else {
                setIsCustomBrand(false);
            }
        }
    }, [visible, initialData]);

    const handleSave = async () => {
        if (!form.name.trim() || !form.price) {
            customAlert('Lỗi', 'Vui lòng nhập tên và giá sản phẩm.');
            return;
        }
        setSaving(true);
        try {
            if (editMode) {
                await api.put(`/admin/products/${editId}`, form);
                customAlert('Thành công', 'Đã cập nhật sản phẩm!');
            } else {
                await api.post('/admin/products', form);
                customAlert('Thành công', 'Đã thêm sản phẩm mới!');
            }
            onSuccess();
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể lưu sản phẩm');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>{editMode ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#64748b" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                        <TextInput label="Tên sản phẩm *" value={form.name} onChangeText={v => setForm({ ...form, name: v })} mode="outlined" style={styles.formInput} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />
                        <View style={styles.rowForm}>
                            <TextInput label="Giá (VND) *" value={form.price} onChangeText={v => setForm({ ...form, price: v })} mode="outlined" keyboardType="numeric" style={[styles.formInput, { flex: 1, marginRight: 10 }]} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />
                            <TextInput label="% Giảm giá" value={String(form.discountPercent)} onChangeText={v => setForm({ ...form, discountPercent: v })} mode="outlined" keyboardType="numeric" style={[styles.formInput, { width: 100 }]} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />
                        </View>
                        
                        <Text style={styles.formLabel}>Thương hiệu:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                            {POPULAR_BRANDS.map(brand => (
                                <TouchableOpacity key={brand} onPress={() => { setForm({ ...form, brand: brand }); setIsCustomBrand(false); }}
                                    style={[styles.catChip, form.brand === brand && !isCustomBrand && styles.catChipActive]}>
                                    <Text style={[styles.catChipText, form.brand === brand && !isCustomBrand && { color: '#fff', fontWeight: 'bold' }]}>{brand}</Text>
                                </TouchableOpacity>
                            ))}
                            <TouchableOpacity onPress={() => { setIsCustomBrand(true); setForm({ ...form, brand: '' }); }}
                                style={[styles.catChip, isCustomBrand && styles.catChipActive]}>
                                <Text style={[styles.catChipText, isCustomBrand && { color: '#fff', fontWeight: 'bold' }]}>Thêm mới...</Text>
                            </TouchableOpacity>
                        </ScrollView>

                        {isCustomBrand && (
                            <TextInput label="Nhập tên thương hiệu mới" value={form.brand} onChangeText={v => setForm({ ...form, brand: v })} mode="outlined" style={styles.formInput} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />
                        )}

                        <TextInput label="URL Hình ảnh" value={form.image} onChangeText={v => setForm({ ...form, image: v })} mode="outlined" style={styles.formInput} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />

                        <Text style={styles.formLabel}>Danh mục:</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                            {CATEGORIES.map(cat => (
                                <TouchableOpacity key={cat} onPress={() => setForm({ ...form, category: cat })}
                                    style={[styles.catChip, form.category === cat && styles.catChipActive]}>
                                    <Text style={[styles.catChipText, form.category === cat && { color: '#fff', fontWeight: 'bold' }]}>{cat}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <TextInput label="Mô tả sản phẩm" value={form.description} onChangeText={v => setForm({ ...form, description: v })} mode="outlined" multiline numberOfLines={3} style={styles.formInput} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />
                        <TextInput label="Thông số kỹ thuật (Ví dụ: RAM: 8GB)" value={form.specs} onChangeText={v => setForm({ ...form, specs: v })} mode="outlined" multiline numberOfLines={4} style={styles.formInput} textColor="#1e293b" theme={{ colors: { primary: '#4f46e5' } }} />

                        <Button mode="contained" onPress={handleSave} loading={saving} disabled={saving} style={styles.saveBtn} labelStyle={styles.saveBtnText}>
                            {editMode ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
                        </Button>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

export default function AdminProductsScreen({ navigation }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // Modal
    const [modalVisible, setModalVisible] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [initialData, setInitialData] = useState(defaultForm);

    const loadProducts = useCallback(async (pageToLoad = 1, append = false) => {
        if (append) setLoadingMore(true);
        else setLoading(true);
        try {
            const res = await api.get(`/admin/products?page=${pageToLoad}&limit=15${search ? `&search=${encodeURIComponent(search)}` : ''}`);
            const data = res.data;
            setProducts(prev => append ? [...prev, ...(data.items || [])] : (data.items || []));
            setHasMore(data.hasMore || false);
            setPage(pageToLoad);
        } catch (e) {
            customAlert('Lỗi', e.response?.data?.message || 'Không thể tải danh sách sản phẩm');
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, [search]);

    useEffect(() => { loadProducts(1); }, [search]);

    const openCreate = () => {
        setInitialData(defaultForm);
        setEditMode(false);
        setEditId(null);
        setModalVisible(true);
    };

    const openEdit = (product) => {
        setInitialData({
            name: product.name || '',
            price: String(product.price || ''),
            category: product.category || 'Khác',
            brand: product.brand || '',
            specs: product.specs || '',
            description: product.description || '',
            image: product.image || '',
            discountPercent: String(product.discountPercent || '0'),
        });
        setEditMode(true);
        setEditId(product.id);
        setModalVisible(true);
    };

    const handleDelete = (product) => {
        customAlert(
            'Xác nhận xoá',
            `Bạn có chắc muốn xoá "${product.name}"?`,
            [
                { text: 'Huỷ', style: 'cancel' },
                {
                    text: 'Xoá', style: 'destructive', onPress: async () => {
                        try {
                            await api.delete(`/admin/products/${product.id}`);
                            setProducts(prev => prev.filter(p => p.id !== product.id));
                        } catch (e) {
                            customAlert('Lỗi', e.response?.data?.message || 'Không thể xoá');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }) => (
        <View style={styles.productCard}>
            <View style={styles.cardTop}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: item.image }} style={styles.productImg} contentFit="contain" />
                    {item.discountPercent > 0 && (
                        <View style={styles.discountBadge}>
                            <Text style={styles.discountText}>-{item.discountPercent}%</Text>
                        </View>
                    )}
                </View>
                <View style={styles.cardInfo}>
                    <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.productMeta}>{item.category} • Đã bán: {item.soldQuantity}</Text>
                    <Text style={styles.productPrice}>{Number(item.price).toLocaleString()} ₫</Text>
                </View>
            </View>
            
            <View style={styles.cardDivider} />
            
            <View style={styles.cardActions}>
                <TouchableOpacity onPress={() => openEdit(item)} style={[styles.actionBtn, styles.editBtn]}>
                    <Ionicons name="pencil-outline" size={18} color="#4f46e5" />
                    <Text style={styles.editBtnText}>Sửa</Text>
                </TouchableOpacity>
                <View style={styles.actionDivider} />
                <TouchableOpacity onPress={() => handleDelete(item)} style={[styles.actionBtn, styles.deleteBtn]}>
                    <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    <Text style={styles.deleteBtnText}>Xóa</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* HERO HEADER */}
            <LinearGradient
                colors={['#4338ca', '#6366f1']}
                style={styles.heroBanner}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Quản lý Sản phẩm</Text>
                    <View style={{ width: 44 }} />
                </View>
            </LinearGradient>

            {/* FLOATING SEARCH BAR */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBox}>
                    <Ionicons name="search" size={22} color="#94a3b8" style={{ marginRight: 10 }} />
                    <RNTextInput
                        style={styles.searchInput}
                        placeholder="Tìm kiếm sản phẩm..."
                        value={search}
                        onChangeText={setSearch}
                        placeholderTextColor="#94a3b8"
                    />
                </View>
            </View>

            {/* LIST */}
            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator animating color="#4f46e5" size="large" />
                </View>
            ) : (
                <FlatList
                    data={products}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    onEndReached={() => hasMore && !loadingMore && loadProducts(page + 1, true)}
                    onEndReachedThreshold={0.2}
                    ListFooterComponent={loadingMore ? <ActivityIndicator animating color="#4f46e5" style={{ marginVertical: 20 }} /> : null}
                    ListEmptyComponent={<Text style={{ textAlign: 'center', color: '#94a3b8', marginTop: 40 }}>Không tìm thấy sản phẩm.</Text>}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* FAB BUTTON */}
            <TouchableOpacity onPress={openCreate} style={styles.fab}>
                <Ionicons name="add" size={32} color="#fff" />
            </TouchableOpacity>

            <ProductFormModal 
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                onSuccess={() => { setModalVisible(false); loadProducts(1); }}
                initialData={initialData}
                editMode={editMode}
                editId={editId}
                styles={styles}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    
    // HEADER
    heroBanner: {
        paddingTop: Platform.OS === 'android' ? 40 : 20,
        paddingBottom: 40, 
        paddingHorizontal: 16,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerTop: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 10,
    },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 22 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },

    // SEARCH BAR
    searchContainer: {
        paddingHorizontal: 20,
        marginTop: -28, 
        zIndex: 10,
    },
    searchBox: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#fff', 
        paddingHorizontal: 16,
        height: 56,
        borderRadius: 28, 
        elevation: 6,
        shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12,
    },
    searchInput: { flex: 1, fontSize: 15, color: '#1e293b' },

    // LIST
    listContent: { padding: 20, paddingBottom: 100, paddingTop: 30 },
    productCard: {
        backgroundColor: '#fff', borderRadius: 20,
        marginBottom: 16, elevation: 3,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10,
        overflow: 'hidden'
    },
    cardTop: { flexDirection: 'row', padding: 16, gap: 12 },
    imageContainer: { width: 80, height: 80, borderRadius: 12, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    productImg: { width: '100%', height: '100%' },
    discountBadge: {
        position: 'absolute', top: -6, left: -6,
        backgroundColor: '#ef4444', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8,
        borderWidth: 2, borderColor: '#fff'
    },
    discountText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
    cardInfo: { flex: 1, justifyContent: 'center' },
    productName: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
    productMeta: { fontSize: 12, color: '#64748b', marginBottom: 6 },
    productPrice: { fontSize: 16, fontWeight: '900', color: '#4f46e5' },
    
    // CARD ACTIONS
    cardDivider: { height: 1, backgroundColor: '#f1f5f9' },
    cardActions: { flexDirection: 'row', alignItems: 'center' },
    actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 6 },
    editBtn: { backgroundColor: '#f8fafc' },
    deleteBtn: { backgroundColor: '#fdf2f8' },
    editBtnText: { color: '#4f46e5', fontWeight: '600', fontSize: 14 },
    deleteBtnText: { color: '#ef4444', fontWeight: '600', fontSize: 14 },
    actionDivider: { width: 1, height: '60%', backgroundColor: '#e2e8f0' },

    // FAB
    fab: {
        position: 'absolute', right: 24, bottom: 30,
        width: 64, height: 64, borderRadius: 32,
        backgroundColor: '#4f46e5',
        alignItems: 'center', justifyContent: 'center',
        elevation: 6,
        shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12,
    },

    // MODAL
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
    modalCard: {
        backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30,
        padding: 24, maxHeight: '90%',
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
    closeBtn: { padding: 4, backgroundColor: '#f1f5f9', borderRadius: 16 },
    formInput: { marginBottom: 14, backgroundColor: '#f8fafc' },
    rowForm: { flexDirection: 'row' },
    formLabel: { fontSize: 15, fontWeight: '700', color: '#334155', marginBottom: 10, marginTop: 4 },
    catChip: {
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
        backgroundColor: '#f1f5f9', marginRight: 10, borderWidth: 1, borderColor: 'transparent'
    },
    catChipActive: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
    catChipText: { fontSize: 14, color: '#475569', fontWeight: '500' },
    saveBtn: { backgroundColor: '#4f46e5', marginTop: 12, borderRadius: 16, paddingVertical: 6 },
    saveBtnText: { fontSize: 16, fontWeight: 'bold' }
});
