import React, { useEffect, useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, StyleSheet, FlatList, ScrollView, TouchableOpacity, RefreshControl, StatusBar } from 'react-native';
import { Image } from 'expo-image';
import { ActivityIndicator, Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import customAlert from '../../utils/customAlert';

const STATUS_LABELS = {
  NEW: 'Đơn mới',
  CONFIRMED: 'Đã xác nhận',
  PREPARING: 'Đang chuẩn bị',
  SHIPPING: 'Đang giao hàng',
  DELIVERED: 'Giao thành công',
  CANCELLED: 'Đã hủy',
};

const STATUS_COLORS = {
  NEW: '#3b82f6',
  CONFIRMED: '#10b981',
  PREPARING: '#f59e0b',
  SHIPPING: '#f59e0b',
  DELIVERED: '#10b981',
  CANCELLED: '#64748b',
};

const TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'WAIT_CONFIRM', label: 'Chờ xác nhận' },
  { key: 'WAIT_PICKUP', label: 'Chờ lấy hàng' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'DELIVERED', label: 'Đã giao' },
  { key: 'REVIEW', label: 'Đánh giá' },
  { key: 'CANCELLED', label: 'Đã huỷ' },
];

export default function OrdersScreen({ route, navigation }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('ALL');

  const loadOrders = async () => {
    try {
      const res = await api.get('/orders');
      setOrders(res.data || []);
    } catch (e) {
      console.log('Load orders error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialTab = route.params?.initialTab || 'ALL';
    setActiveTab(initialTab);
    loadOrders();
  }, [route.params?.initialTab]);

  useFocusEffect(useCallback(() => { loadOrders(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const handleCancel = (orderId) => {
    customAlert("Xác nhận hủy đơn", "Bạn có chắc chắn muốn hủy đơn hàng này không?", [
      { text: "Không", style: "cancel" },
      { 
        text: "Hủy đơn", 
        style: "destructive", 
        onPress: async () => {
          try {
            const res = await api.post('/orders/cancel', { orderId });
            customAlert("Thông báo", res.data?.message || 'Đã xử lý yêu cầu hủy đơn.');
            loadOrders();
          } catch (e) {
            customAlert("Lỗi", e.response?.data?.message || 'Không thể hủy đơn hàng');
          }
        } 
      }
    ]);
  };

  const getFilteredOrders = () => {
    if (activeTab === 'ALL') return orders;
    if (activeTab === 'WAIT_CONFIRM') return orders.filter(o => o.status === 'NEW');
    if (activeTab === 'WAIT_PICKUP') return orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PREPARING');
    if (activeTab === 'SHIPPING') return orders.filter(o => o.status === 'SHIPPING');
    if (activeTab === 'DELIVERED') return orders.filter(o => o.status === 'DELIVERED');
    if (activeTab === 'REVIEW') return orders.filter(o => o.status === 'DELIVERED' && o.OrderItems?.some(oi => !oi.isRated));
    if (activeTab === 'CANCELLED') return orders.filter(o => o.status === 'CANCELLED');
    return orders;
  };

  const filteredOrders = getFilteredOrders();

  const renderOrderItem = ({ item }) => {
    const statusColor = STATUS_COLORS[item.status] || '#64748b';
    const statusLabel = STATUS_LABELS[item.status] || item.status;

    return (
      <View style={styles.orderCard}>
        {/* Shop Header */}
        <View style={styles.shopRow}>
          <View style={styles.shopInfo}>
            <View style={styles.shopIconBg}>
                <Ionicons name="storefront" size={16} color="#4f46e5" />
            </View>
            <Text style={styles.shopName}>NovaStore</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>

        {/* Products */}
        {item.OrderItems?.map((oi, index) => (
          <TouchableOpacity 
            key={oi.id || index}
            style={styles.productRow}
            onPress={() => navigation.navigate('ProductDetail', { id: oi.productId })}
          >
            <View style={styles.imageWrapper}>
                <Image 
                source={{ uri: oi.image || 'https://via.placeholder.com/150' }} 
                style={styles.productImage} 
                contentFit="cover"
                />
            </View>
            <View style={styles.productDetails}>
              <Text style={styles.productName} numberOfLines={2}>{oi.name}</Text>
              <Text style={styles.productVariant}>Phân loại: Mặc định</Text>
              <View style={styles.priceRow}>
                  <Text style={styles.productPrice}>₫{oi.unitPrice?.toLocaleString()}</Text>
                  <Text style={styles.productQty}>x{oi.quantity}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Total & Actions */}
        <View style={styles.orderFooter}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán ({item.OrderItems?.length} SP):</Text>
            <Text style={styles.totalValue}>₫{item.totalAmount?.toLocaleString()}</Text>
          </View>
          
          <View style={styles.actionRow}>
            {['NEW', 'CONFIRMED', 'PREPARING'].includes(item.status) && (
              <TouchableOpacity 
                style={[styles.actionBtn, styles.btnOutline]} 
                onPress={() => handleCancel(item.id)}
              >
                <Text style={styles.btnOutlineText}>{item.status === 'PREPARING' ? 'Yêu cầu hủy' : 'Hủy đơn'}</Text>
              </TouchableOpacity>
            )}
            
            {item.status === 'DELIVERED' && item.OrderItems?.some(oi => !oi.isRated) && (
              <TouchableOpacity 
                style={[styles.actionBtn, styles.btnPrimary]}
                onPress={() => navigation.navigate('WriteReview', { 
                  orderId: item.id, 
                  product: item.OrderItems.find(oi => !oi.isRated) || item.OrderItems[0] 
                })}
              >
                <Text style={styles.btnPrimaryText}>Đánh giá ngay</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
                style={[styles.actionBtn, (item.status === 'DELIVERED' || item.status === 'CANCELLED') ? styles.btnOutline : styles.btnPrimary]}
                onPress={() => navigation.navigate('ProductDetail', { id: item.OrderItems[0]?.productId })} 
            >
              <Text style={(item.status === 'DELIVERED' || item.status === 'CANCELLED') ? styles.btnOutlineText : styles.btnPrimaryText}>Mua lại</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Đơn hàng</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContainer}>
          {TABS.map(tab => (
            <TouchableOpacity 
              key={tab.key} 
              style={[styles.tabItem, activeTab === tab.key && styles.activeTabItem]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabLabel, activeTab === tab.key && styles.activeTabLabel]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator color="#4f46e5" size="large" />
        </View>
      ) : filteredOrders.length === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyIconCircle}>
              <Ionicons name="receipt-outline" size={48} color="#94a3b8" />
          </View>
          <Text style={styles.emptyText}>Chưa có đơn hàng nào</Text>
          <Text style={styles.emptySubText}>Hãy khám phá thêm các sản phẩm mới nhé!</Text>
          <TouchableOpacity style={styles.shopNowBtn} onPress={() => navigation.navigate('MainApp', { screen: 'HomeTab' })}>
              <Text style={styles.shopNowText}>Tiếp tục mua sắm</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={item => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4f46e5']} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  searchBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-end' },
  
  tabsWrapper: { backgroundColor: '#fff', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  tabsContainer: { paddingHorizontal: 16, gap: 8 },
  tabItem: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#f1f5f9' },
  activeTabItem: { backgroundColor: '#4f46e5' },
  tabLabel: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  activeTabLabel: { color: '#fff' },

  listContent: { paddingBottom: 40, paddingTop: 8 },
  orderCard: { backgroundColor: '#fff', borderRadius: 24, marginHorizontal: 20, marginTop: 16, padding: 16, elevation: 4, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.05, shadowRadius: 12 },
  
  shopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  shopInfo: { flexDirection: 'row', alignItems: 'center' },
  shopIconBg: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  shopName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '700' },

  productRow: { flexDirection: 'row', marginBottom: 16 },
  imageWrapper: { width: 72, height: 72, borderRadius: 16, backgroundColor: '#f1f5f9', padding: 8 },
  productImage: { width: '100%', height: '100%', borderRadius: 8 },
  productDetails: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  productName: { fontSize: 14, fontWeight: '600', color: '#1f2937', marginBottom: 4, lineHeight: 20 },
  productVariant: { fontSize: 12, color: '#64748b', marginBottom: 8 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 14, fontWeight: '700', color: '#4f46e5' },
  productQty: { fontSize: 13, color: '#94a3b8', fontWeight: '500' },

  orderFooter: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 16, marginTop: 4 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 16 },
  totalLabel: { fontSize: 13, color: '#64748b', marginRight: 8 },
  totalValue: { fontSize: 16, fontWeight: '800', color: '#111827' },
  
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  actionBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, minWidth: 100, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: '#4f46e5' },
  btnPrimaryText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  btnOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  btnOutlineText: { color: '#475569', fontSize: 13, fontWeight: '600' },

  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 100 },
  emptyIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyText: { color: '#1e293b', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  emptySubText: { color: '#64748b', fontSize: 13, marginBottom: 24 },
  shopNowBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24 },
  shopNowText: { color: '#fff', fontSize: 14, fontWeight: '700' }
});
