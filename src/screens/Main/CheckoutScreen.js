import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Modal,
  FlatList,
  StatusBar
} from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput, Button, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import customAlert from '../../utils/customAlert';

export default function CheckoutScreen({ route, navigation }) {
  const { 
    selectedItems = [],
    checkoutItems = [],
    displayTotalQuantity = 0, 
    displayTotalAmount = 0,
    availablePoints: passedPoints = 0
  } = route.params || {};

  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [pointsToUse, setPointsToUse] = useState('');
  const [placing, setPlacing] = useState(false);
  const [availablePoints, setAvailablePoints] = useState(passedPoints);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [isCouponModalVisible, setIsCouponModalVisible] = useState(false);

  useEffect(() => {
    api.get('/users/wallet')
      .then(res => {
        setAvailablePoints(res.data?.points || 0);
        setAvailableCoupons(res.data?.coupons || []);
      })
      .catch(() => {});
  }, []);

  const selectedCouponObj = availableCoupons.find(c => c.code === couponCode);
  const discountPercent = selectedCouponObj ? selectedCouponObj.discountPercent : 0;
  const discountAmount = (displayTotalAmount * discountPercent) / 100;
  
  const parsedPointsToUse = parseInt(pointsToUse) || 0;
  const pointsDiscountAmount = parsedPointsToUse * 1000;
  
  let finalTotalAmount = displayTotalAmount - discountAmount - pointsDiscountAmount;
  if (finalTotalAmount < 0) finalTotalAmount = 0;

  const handlePointsChange = (text) => {
    if (text === '') {
        setPointsToUse('');
        return;
    }

    let numericValue = parseInt(text.replace(/[^0-9]/g, '')) || 0;
    
    if (numericValue > availablePoints) {
        numericValue = availablePoints;
        customAlert('Thông báo', `Bạn chỉ có tối đa ${availablePoints} điểm.`);
    }

    const maxPointsAllowedByAmount = Math.ceil((displayTotalAmount - discountAmount) / 1000);
    if (numericValue > maxPointsAllowedByAmount && maxPointsAllowedByAmount > 0) {
        numericValue = maxPointsAllowedByAmount;
        customAlert('Thông báo', `Bạn chỉ có thể dùng tối đa ${maxPointsAllowedByAmount} điểm cho đơn hàng này.`);
    } else if (maxPointsAllowedByAmount <= 0) {
        numericValue = 0;
    }

    setPointsToUse(numericValue.toString());
  };

  const handleCheckout = async () => {
    if (!selectedItems || selectedItems.length === 0) {
      customAlert('Thông báo', 'Không có sản phẩm nào để thanh toán.');
      return;
    }
    if (!address.trim()) {
      customAlert('Thông báo', 'Vui lòng nhập địa chỉ nhận hàng.');
      return;
    }
    if (!phone.trim()) {
      customAlert('Thông báo', 'Vui lòng nhập số điện thoại nhận hàng.');
      return;
    }

    
    const itemIds = checkoutItems.map(item => item.productId).filter(Boolean);
    if (!itemIds || itemIds.length === 0) {
      customAlert('Lỗi nghiêm trọng', 'Không lấy được thông tin định danh sản phẩm. Vui lòng thử lại.');
      return;
    }

    setPlacing(true);
    try {
      const res = await api.post('/orders/checkout-cod', {
        address,
        phone,
        note,
        couponCode: couponCode.trim() || undefined,
        pointsToUse: Number(pointsToUse) || undefined,
        selectedProductIds: itemIds
      });
      customAlert('Thành công', res.data?.message || 'Đặt hàng thành công!');
      navigation.replace('Orders');
    } catch (e) {
      console.log('Checkout error:', e);
      customAlert('Lỗi', e.response?.data?.message || e.message || 'Đặt hàng thất bại');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thanh toán</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Delivery Address Section */}
        <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                    <Ionicons name="location" size={20} color="#4f46e5" />
                </View>
                <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>
            </View>
            <TextInput
                label="Địa chỉ nhận hàng (Bắt buộc)"
                value={address}
                onChangeText={setAddress}
                mode="outlined"
                style={styles.input}
                outlineColor="#e2e8f0"
                activeOutlineColor="#4f46e5"
                textColor="#111827"
                theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
            />
            <TextInput
                label="Số điện thoại (Bắt buộc)"
                value={phone}
                onChangeText={setPhone}
                mode="outlined"
                keyboardType="phone-pad"
                style={styles.input}
                outlineColor="#e2e8f0"
                activeOutlineColor="#4f46e5"
                textColor="#111827"
                theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
            />
            <TextInput
                label="Ghi chú (Tùy chọn)"
                value={note}
                onChangeText={setNote}
                mode="outlined"
                multiline
                style={[styles.input, { minHeight: 80 }]}
                outlineColor="#e2e8f0"
                activeOutlineColor="#4f46e5"
                textColor="#111827"
                theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
            />
        </View>

        {/* Product List Section */}
        <View style={[styles.sectionCard, { padding: 0 }]}>
            <View style={[styles.sectionHeader, { padding: 20, paddingBottom: 12 }]}>
                <View style={styles.iconCircle}>
                    <Ionicons name="bag-handle" size={20} color="#4f46e5" />
                </View>
                <Text style={styles.sectionTitle}>Sản phẩm đã chọn</Text>
            </View>
            
            {checkoutItems.map((item, index) => (
                <View key={item.id || index}>
                    <View style={styles.productRow}>
                        <View style={styles.productImageBox}>
                            <Image source={{ uri: item.image }} style={styles.productImage} contentFit="contain" />
                        </View>
                        <View style={styles.productInfo}>
                            <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                            {item.variantName ? (
                                <Text style={styles.variantInfo}>{item.variantName}</Text>
                            ) : null}
                            <View style={styles.priceRow}>
                                <Text style={styles.productPrice}>{item.price?.toLocaleString()} ₫</Text>
                                <Text style={styles.productQty}>x{item.quantity}</Text>
                            </View>
                        </View>
                    </View>
                </View>
            ))}

            <View style={styles.itemSummary}>
                 <Text style={styles.itemSummaryText}>Tổng cộng ({displayTotalQuantity} SP): </Text>
                 <Text style={styles.itemSummaryValue}>{displayTotalAmount?.toLocaleString()} ₫</Text>
            </View>
        </View>

        {/* Discount & Points Section */}
        <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                    <Ionicons name="ticket" size={20} color="#4f46e5" />
                </View>
                <Text style={styles.sectionTitle}>Ưu đãi & Điểm thưởng</Text>
            </View>
            
            <TouchableOpacity 
                style={styles.couponSelector}
                onPress={() => setIsCouponModalVisible(true)}
            >
                <View style={{ flex: 1 }}>
                    <Text style={styles.couponSelectorLabel}>Mã giảm giá</Text>
                    <Text style={[styles.couponSelectorValue, !couponCode && { color: '#94a3b8' }]}>
                        {couponCode ? couponCode : 'Nhấn để chọn mã'}
                    </Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#94a3b8" />
            </TouchableOpacity>
            
            <TextInput
                label={`Dùng điểm (Bạn có: ${availablePoints || 0})`}
                value={pointsToUse}
                onChangeText={handlePointsChange}
                mode="outlined"
                keyboardType="number-pad"
                style={styles.input}
                placeholder="1 điểm = 1.000 ₫"
                outlineColor="#e2e8f0"
                activeOutlineColor="#4f46e5"
                textColor="#111827"
                theme={{ colors: { onSurfaceVariant: '#94a3b8', primary: '#4f46e5' }, roundness: 16 }}
                right={<TextInput.Icon icon="star-four-points-outline" color="#f59e0b" />}
            />
        </View>

        {/* Payment Summary Section */}
        <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
                <View style={styles.iconCircle}>
                    <Ionicons name="receipt-outline" size={20} color="#4f46e5" />
                </View>
                <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
            </View>
            
            <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Tổng tiền hàng</Text>
                <Text style={styles.summaryPrice}>{displayTotalAmount?.toLocaleString()} ₫</Text>
            </View>
            <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Phí vận chuyển</Text>
                <Text style={styles.summaryPrice}>Miễn phí</Text>
            </View>
            {discountAmount > 0 && (
                <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>Voucher giảm giá</Text>
                    <Text style={[styles.summaryPrice, { color: '#10b981' }]}>- {discountAmount.toLocaleString()} ₫</Text>
                </View>
            )}
            {pointsDiscountAmount > 0 && (
                <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>Dùng điểm</Text>
                    <Text style={[styles.summaryPrice, { color: '#10b981' }]}>- {pointsDiscountAmount.toLocaleString()} ₫</Text>
                </View>
            )}
            
            <View style={styles.summaryDivider} />
            
            <View style={styles.summaryLineFinal}>
                <Text style={styles.summaryLabelFinal}>Tổng thanh toán</Text>
                <Text style={styles.summaryPriceFinal}>
                    {finalTotalAmount?.toLocaleString()} ₫
                </Text>
            </View>
        </View>

      </ScrollView>

      {/* Footer Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.totalBarContainer}>
            <Text style={styles.totalBarLabel}>Tổng thanh toán</Text>
            <Text style={styles.totalBarPrice}>{finalTotalAmount?.toLocaleString()} ₫</Text>
        </View>
        <TouchableOpacity
            onPress={handleCheckout}
            disabled={placing}
            style={[styles.checkoutBtn, placing && { opacity: 0.7 }]}
        >
            <Text style={styles.checkoutBtnText}>
                {placing ? 'ĐANG XỬ LÝ...' : 'ĐẶT HÀNG'}
            </Text>
        </TouchableOpacity>
      </View>
      
      {/* Coupon Modal */}
      <Modal visible={isCouponModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Ưu đãi của bạn</Text>
                    <TouchableOpacity onPress={() => setIsCouponModalVisible(false)} style={styles.modalCloseBtn}>
                        <Ionicons name="close" size={24} color="#111827" />
                    </TouchableOpacity>
                </View>
                
                {availableCoupons.length === 0 ? (
                    <View style={styles.emptyCouponBox}>
                        <Ionicons name="ticket-outline" size={48} color="#cbd5e1" />
                        <Text style={styles.emptyCouponText}>Bạn chưa có mã giảm giá nào.</Text>
                    </View>
                ) : (
                    <FlatList
                        data={availableCoupons}
                        keyExtractor={(item) => item.code}
                        contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
                        showsVerticalScrollIndicator={false}
                        renderItem={({ item }) => (
                            <TouchableOpacity 
                                style={[styles.couponItem, couponCode === item.code && styles.couponItemSelected]}
                                onPress={() => {
                                    setCouponCode(item.code);
                                    setIsCouponModalVisible(false);
                                }}
                            >
                                <View style={[styles.couponIconBox, couponCode === item.code && { backgroundColor: '#4f46e5' }]}>
                                    <Ionicons name="ticket" size={24} color={couponCode === item.code ? "#fff" : "#64748b"} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.couponItemCode, couponCode === item.code && { color: '#4f46e5' }]}>{item.code}</Text>
                                    <Text style={styles.couponItemDesc}>{item.description}</Text>
                                </View>
                                {couponCode === item.code && <Ionicons name="checkmark-circle" size={28} color="#4f46e5" />}
                            </TouchableOpacity>
                        )}
                    />
                )}
            </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 16,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  scrollContent: { padding: 16, paddingBottom: 40 },

  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 12 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  
  input: { marginBottom: 12, backgroundColor: '#fff', fontSize: 15 },
  
  productRow: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  productImageBox: { width: 80, height: 80, borderRadius: 16, backgroundColor: '#f8fafc', padding: 8, justifyContent: 'center', alignItems: 'center' },
  productImage: { width: '100%', height: '100%' },
  productInfo: { flex: 1, marginLeft: 16 },
  productName: { fontSize: 15, fontWeight: '700', color: '#1e293b', lineHeight: 22, marginBottom: 6 },
  variantInfo: { fontSize: 13, color: '#4f46e5', backgroundColor: '#eef2ff', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginBottom: 8, fontWeight: '600' },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  productQty: { fontSize: 14, color: '#64748b', fontWeight: '600' },

  itemSummary: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', padding: 20, backgroundColor: '#f8fafc', borderBottomLeftRadius: 24, borderBottomRightRadius: 24, marginTop: 8 },
  itemSummaryText: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  itemSummaryValue: { fontSize: 18, fontWeight: '700', color: '#4f46e5' },

  couponSelector: { flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 20, backgroundColor: '#f8fafc', marginBottom: 16 },
  couponSelectorLabel: { fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 4 },
  couponSelectorValue: { fontSize: 15, fontWeight: '700', color: '#4f46e5' },

  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  summaryLabel: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  summaryPrice: { fontSize: 14, color: '#1e293b', fontWeight: '700' },
  summaryDivider: { height: 1, backgroundColor: '#e2e8f0', my: 16, marginVertical: 16 },
  summaryLineFinal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabelFinal: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  summaryPriceFinal: { fontSize: 24, color: '#4f46e5', fontWeight: '800' },

  bottomBar: { backgroundColor: '#ffffff', flexDirection: 'row', paddingHorizontal: 20, paddingTop: 16, paddingBottom: Platform.OS === 'ios' ? 40 : 24, borderTopWidth: 1, borderTopColor: '#f1f5f9', elevation: 24, shadowColor: '#000', shadowOffset: {width:0, height:-4}, shadowOpacity: 0.05, shadowRadius: 12 },
  totalBarContainer: { flex: 1, justifyContent: 'center' },
  totalBarLabel: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  totalBarPrice: { fontSize: 22, fontWeight: '800', color: '#4f46e5', marginTop: 2 },
  checkoutBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 32, justifyContent: 'center', alignItems: 'center', borderRadius: 28, height: 56, elevation: 4, shadowColor: '#4f46e5', shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8 },
  checkoutBtnText: { fontSize: 16, fontWeight: '700', color: '#ffffff', letterSpacing: 0.5 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  modalCloseBtn: { padding: 4, backgroundColor: '#f1f5f9', borderRadius: 20 },
  emptyCouponBox: { alignItems: 'center', padding: 40 },
  emptyCouponText: { textAlign: 'center', color: '#64748b', fontSize: 15, fontWeight: '500', marginTop: 16 },
  couponItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 20, backgroundColor: '#f8fafc', marginBottom: 16 },
  couponItemSelected: { borderColor: '#4f46e5', backgroundColor: '#eef2ff' },
  couponIconBox: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  couponItemCode: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  couponItemDesc: { fontSize: 13, color: '#64748b', lineHeight: 20 },
});
