import customAlert from '../../utils/customAlert';
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { Image } from 'expo-image';
import { ActivityIndicator, Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

export default function CartScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [loading, setLoading] = useState(true);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [selectedItems, setSelectedItems] = useState([]);

  const loadCart = async () => {
    setLoading(true);
    try {
      const res = await api.get('/cart');
      const data = res.data || {};
      setItems(data.items || []);
      setTotalAmount(data.totalAmount || 0);
      setTotalQuantity(data.totalQuantity || 0);

      const walletRes = await api.get('/users/wallet').catch(() => null);
      if (walletRes && walletRes.data) {
          setAvailablePoints(walletRes.data.points || 0);
      }
    } catch (e) {
      console.log('Load cart error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadCart);
    return unsubscribe;
  }, [navigation]);

  const setCartFromResponse = (data) => {
    setItems(data.items || []);
    setTotalAmount(data.totalAmount || 0);
    setTotalQuantity(data.totalQuantity || 0);
  };

  const changeQuantity = async (productId, variantId, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(productId, variantId);
      return;
    }
    try {
      const res = await api.put('/cart/update', { productId, variantId, quantity: newQty });
      setCartFromResponse(res.data || {});
    } catch (e) {}
  };

  const handleRemoveItem = (productId, variantId) => {
    customAlert("Xóa sản phẩm", "Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?", [
        { text: "Hủy", style: "cancel" },
        { 
          text: "Xóa", style: "destructive", 
          onPress: async () => {
            try {
              const res = await api.post('/cart/remove', { productId, variantId });
              setCartFromResponse(res.data || {});
            } catch (e) {}
          } 
        }
    ]);
  };

  const navigateToCheckout = () => {
    if (selectedItems.length === 0) return alert('Vui lòng chọn ít nhất 1 sản phẩm.');
    navigation.navigate('Checkout', {
      selectedItems,
      checkoutItems: items.filter(item => {
        const itemKey = item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`;
        return selectedItems.includes(itemKey);
      }),
      displayTotalQuantity,
      displayTotalAmount,
      availablePoints
    });
  };

  const toggleSelect = (key) => {
    setSelectedItems(prev => prev.includes(key) ? prev.filter(id => id !== key) : [...prev, key]);
  };

  const isAllSelected = items.length > 0 && items.every(item => {
    const itemKey = item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`;
    return selectedItems.includes(itemKey);
  });

  const toggleSelectAll = () => {
    if (isAllSelected) setSelectedItems([]);
    else setSelectedItems(items.map(item => item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`));
  };

  const displayTotalAmount = items
    .filter(item => {
        const itemKey = item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`;
        return selectedItems.includes(itemKey);
    })
    .reduce((sum, item) => sum + (item.lineTotal || (item.price * item.quantity) || 0), 0);

  const displayTotalQuantity = items
    .filter(item => {
        const itemKey = item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`;
        return selectedItems.includes(itemKey);
    })
    .reduce((sum, item) => sum + item.quantity, 0);

  const renderItem = ({ item }) => {
    const itemKey = item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`;
    const isSelected = selectedItems.includes(itemKey);
    return (
      <View style={[styles.itemCard, isSelected && styles.itemCardSelected]}>
        <TouchableOpacity onPress={() => toggleSelect(itemKey)} style={styles.checkCol}>
           <View style={[styles.customCheckbox, isSelected && styles.customCheckboxActive]}>
               {isSelected && <Ionicons name="checkmark" size={16} color="#fff" />}
           </View>
        </TouchableOpacity>
        
        <View style={styles.imgCol}>
            <Image source={{ uri: item.image }} style={styles.itemImage} contentFit="contain" />
        </View>

        <View style={styles.infoCol}>
          <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
          {item.variantName ? <Text style={styles.variantLabel} numberOfLines={1}>{item.variantName}</Text> : null}
          <Text style={styles.itemPrice}>{item.price.toLocaleString()} ₫</Text>
          
          <View style={styles.actionRow}>
            <View style={styles.stepperBox}>
                <TouchableOpacity style={styles.stepperBtn} onPress={() => changeQuantity(item.productId, item.variantId, item.quantity - 1)}>
                    <Ionicons name="remove" size={16} color="#4b5563" />
                </TouchableOpacity>
                <Text style={styles.stepperVal}>{item.quantity}</Text>
                <TouchableOpacity style={styles.stepperBtn} onPress={() => changeQuantity(item.productId, item.variantId, item.quantity + 1)}>
                    <Ionicons name="add" size={16} color="#4b5563" />
                </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => handleRemoveItem(item.productId, item.variantId)} style={styles.trashBtn}>
                <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
          <Text style={styles.headerTitle}>Giỏ Hàng</Text>
          <Text style={styles.headerSubtitle}>{items.length} Sản phẩm</Text>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color="#4f46e5" /></View>
      ) : items.length === 0 ? (
        <View style={styles.center}><Ionicons name="cart-outline" size={80} color="#cbd5e1" /><Text style={styles.emptyText}>Giỏ hàng trống</Text></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id || item.id || `${item.productId}-${item.variantId || 'no-var'}`}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 180 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Receipt Style Bottom Sheet */}
      <View style={styles.receiptCard}>
        <View style={styles.selectAllRow}>
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={toggleSelectAll}>
             <View style={[styles.customCheckbox, isAllSelected && styles.customCheckboxActive]}>
                 {isAllSelected && <Ionicons name="checkmark" size={16} color="#fff" />}
             </View>
             <Text style={styles.selectAllText}>Chọn tất cả ({items.length})</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.dashedLine} />

        <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng cộng ({displayTotalQuantity} SP)</Text>
            <Text style={styles.totalValue}>{displayTotalAmount.toLocaleString()} ₫</Text>
        </View>

        <TouchableOpacity 
            style={[styles.checkoutBtn, selectedItems.length === 0 && styles.checkoutBtnDisabled]} 
            onPress={navigateToCheckout}
            disabled={selectedItems.length === 0}
            activeOpacity={0.8}
        >
            <Text style={styles.checkoutBtnText}>THANH TOÁN</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingTop: Platform.OS === 'ios' ? 10 : 40, paddingHorizontal: 20, paddingBottom: 16, backgroundColor: '#f8fafc' },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#111827' },
  headerSubtitle: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 16, marginTop: 12 },
  
  itemCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 24, padding: 16, marginBottom: 16, elevation: 4, shadowColor: '#000', shadowOffset: {width:0, height:6}, shadowOpacity: 0.05, shadowRadius: 12, borderWidth: 1.5, borderColor: 'transparent' },
  itemCardSelected: { borderColor: '#4f46e5' },
  checkCol: { justifyContent: 'center', marginRight: 12 },
  customCheckbox: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  customCheckboxActive: { borderColor: '#4f46e5', backgroundColor: '#4f46e5' },
  
  imgCol: { marginRight: 16 },
  itemImage: { width: 80, height: 80, borderRadius: 16, backgroundColor: '#f1f5f9' },
  
  infoCol: { flex: 1, justifyContent: 'center' },
  itemName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 4 },
  variantLabel: { fontSize: 12, color: '#6b7280', backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', overflow: 'hidden', marginBottom: 8 },
  itemPrice: { fontSize: 16, color: '#4f46e5', fontWeight: '800', marginBottom: 12 },
  
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepperBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 4 },
  stepperBtn: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.1, shadowRadius:2 },
  stepperVal: { width: 32, textAlign: 'center', fontSize: 14, fontWeight: '700', color: '#111827' },
  trashBtn: { padding: 8, backgroundColor: '#fef2f2', borderRadius: 12 },
  
  receiptCard: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: Platform.OS === 'ios' ? 34 : 24, elevation: 20, shadowColor: '#000', shadowOffset: {width:0, height:-10}, shadowOpacity: 0.1, shadowRadius: 20 },
  selectAllRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  selectAllText: { fontSize: 14, fontWeight: '600', color: '#4b5563', marginLeft: 12 },
  dashedLine: { height: 1, borderWidth: 1, borderStyle: 'dashed', borderColor: '#e2e8f0', width: '100%', marginBottom: 16 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  totalLabel: { fontSize: 15, color: '#6b7280', fontWeight: '500' },
  totalValue: { fontSize: 22, fontWeight: '800', color: '#111827' },
  
  checkoutBtn: { backgroundColor: '#4f46e5', borderRadius: 999, height: 56, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: '#4f46e5', shadowOffset: {width:0, height:8}, shadowOpacity: 0.3, shadowRadius: 16 },
  checkoutBtnDisabled: { backgroundColor: '#94a3b8', shadowOpacity: 0, elevation: 0 },
  checkoutBtnText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 1 },
});
