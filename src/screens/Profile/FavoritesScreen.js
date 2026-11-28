import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, ActivityIndicator, Button } from 'react-native-paper';
import { Image } from 'expo-image';
import api from '../../services/api';

export default function FavoritesScreen({ navigation }) {
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const res = await api.get('/favorites');
                setFavorites(res.data || []);
            } catch (e) {
                console.log('Load favorites error:', e);
            } finally {
                setLoading(false);
            }
        };
        const unsubscribe = navigation.addListener('focus', load);
        return unsubscribe;
    }, [navigation]);

    const renderItem = ({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('ProductDetail', { id: item.id })}>
            <View style={styles.imageBox}>
                <Image source={{ uri: item.image }} style={styles.image} contentFit="contain" />
            </View>
            <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.price}>{item.price.toLocaleString()} ₫</Text>
            </View>
            <View style={styles.heartPill}>
                <Ionicons name="heart" size={18} color="#ec4899" />
            </View>
        </TouchableOpacity>
    );

    const renderHeader = () => (
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#1e293b" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Sản phẩm yêu thích</Text>
            <View style={{ width: 44 }} />
        </View>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            {renderHeader()}
            {loading ? (
                <View style={styles.center}><ActivityIndicator animating color="#4f46e5" /></View>
            ) : favorites.length === 0 ? (
                <View style={styles.center}>
                    <View style={styles.emptyIconBox}>
                        <Ionicons name="heart-dislike-outline" size={60} color="#cbd5e1" />
                    </View>
                    <Text style={styles.emptyText}>Chưa có sản phẩm yêu thích.</Text>
                    <Button 
                        mode="contained" 
                        onPress={() => navigation.navigate('MainApp', { screen: 'HomeTab' })}
                        style={styles.exploreBtn}
                        labelStyle={styles.exploreBtnText}
                    >
                        Khám phá ngay
                    </Button>
                </View>
            ) : (
                <FlatList
                    data={favorites}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Platform.OS === 'ios' ? 50 : 30, paddingBottom: 16, paddingHorizontal: 12, backgroundColor: '#fff' },
    backBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    emptyIconBox: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
    emptyText: { color: '#64748b', fontSize: 16, fontWeight: '600', marginBottom: 24 },
    exploreBtn: { backgroundColor: '#4f46e5', borderRadius: 28, height: 50, justifyContent: 'center', paddingHorizontal: 20 },
    exploreBtnText: { fontSize: 15, fontWeight: '700', letterSpacing: 0.5 },
    
    card: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, borderRadius: 24, marginBottom: 16, alignItems: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 },
    imageBox: { width: 80, height: 80, borderRadius: 16, backgroundColor: '#f8fafc', padding: 8, marginRight: 16, justifyContent: 'center', alignItems: 'center' },
    image: { width: '100%', height: '100%' },
    info: { flex: 1, justifyContent: 'center' },
    name: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 8, lineHeight: 22 },
    price: { fontSize: 16, fontWeight: '800', color: '#4f46e5' },
    heartPill: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fce7f3', justifyContent: 'center', alignItems: 'center', marginLeft: 10 }
});
