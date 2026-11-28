import React, { useState } from 'react';
import {
    View,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    TextInput
} from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import api from '../../services/api';
import customAlert from '../../utils/customAlert';

export default function WriteReviewScreen({ route, navigation }) {
    const { orderId, product } = route.params;
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!comment.trim()) {
            customAlert('Thông báo', 'Vui lòng nhập cảm nhận của bạn về sản phẩm.');
            return;
        }

        setLoading(true);
        try {
            const res = await api.post(`/products/${product.productId}/reviews`, {
                rating,
                comment,
                orderId
            });
            customAlert('Thành công', res.data?.message || 'Cảm ơn bạn đã đánh giá sản phẩm!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (error) {
            console.log('Submit review error:', error);
            customAlert('Lỗi', error.response?.data?.message || 'Không thể gửi đánh giá lúc này. Vui lòng thử lại sau.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1e293b" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Viết đánh giá</Text>
                <View style={{ width: 44 }} />
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* Product Info */}
                    <View style={styles.productCard}>
                        <Image
                            source={{ uri: product.image }}
                            style={styles.productImage}
                            contentFit="contain"
                        />
                        <View style={styles.productDetails}>
                            <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
                            <View style={styles.orderIdPill}>
                                <Text style={styles.orderId}>Mã đơn: {orderId}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Rating Section */}
                    <View style={styles.ratingSection}>
                        <Text style={styles.sectionLabel}>Chất lượng sản phẩm</Text>
                        <View style={styles.starsRow}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <TouchableOpacity
                                    key={star}
                                    onPress={() => setRating(star)}
                                    style={styles.starBtn}
                                >
                                    <Ionicons
                                        name={star <= rating ? "star" : "star-outline"}
                                        size={44}
                                        color={star <= rating ? "#f59e0b" : "#cbd5e1"}
                                    />
                                </TouchableOpacity>
                            ))}
                        </View>
                        
                        <View style={styles.ratingPill}>
                            <Text style={styles.ratingText}>
                                {rating === 1 && 'Rất tệ'}
                                {rating === 2 && 'Tệ'}
                                {rating === 3 && 'Bình thường'}
                                {rating === 4 && 'Tốt'}
                                {rating === 5 && 'Tuyệt vời'}
                            </Text>
                        </View>
                    </View>

                    {/* Comment Section */}
                    <View style={styles.commentSection}>
                        <View style={styles.inputWrapper}>
                            <TextInput
                                placeholder="Hãy chia sẻ nhận xét của bạn về sản phẩm này nhé..."
                                placeholderTextColor="#94a3b8"
                                multiline
                                numberOfLines={6}
                                value={comment}
                                onChangeText={setComment}
                                style={styles.input}
                                textAlignVertical="top"
                                maxLength={500}
                            />
                            <Text style={styles.charCount}>{comment.length}/500</Text>
                        </View>
                    </View>
                </ScrollView>

                {/* Footer Button */}
                <View style={styles.footer}>
                    <TouchableOpacity 
                        style={[styles.submitBtn, loading && styles.submitBtnDisabled]} 
                        onPress={handleSubmit} 
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Text style={styles.submitBtnText}>Gửi đánh giá</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingTop: Platform.OS === 'android' ? 40 : 12,
        paddingBottom: 16,
        backgroundColor: '#fff',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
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
        color: '#1e293b',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },
    
    // Product Card
    productCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 20,
        alignItems: 'center',
        marginBottom: 24,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
    },
    productImage: {
        width: 72,
        height: 72,
        borderRadius: 16,
        backgroundColor: '#f1f5f9',
    },
    productDetails: {
        flex: 1,
        marginLeft: 16,
    },
    productName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 8,
        lineHeight: 22,
    },
    orderIdPill: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    orderId: {
        fontSize: 12,
        color: '#64748b',
        fontWeight: '600',
    },

    // Rating Section
    ratingSection: {
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 24,
        borderRadius: 24,
        marginBottom: 24,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
    },
    sectionLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1e293b',
        marginBottom: 20,
    },
    starsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 16,
    },
    starBtn: {
        marginHorizontal: 8,
    },
    ratingPill: {
        backgroundColor: '#eef2ff',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    ratingText: {
        fontSize: 14,
        color: '#4f46e5',
        fontWeight: '700',
    },

    // Comment Section
    commentSection: {
        marginBottom: 20,
    },
    inputWrapper: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 16,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 10,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    input: {
        fontSize: 15,
        color: '#1e293b',
        minHeight: 120,
        lineHeight: 24,
    },
    charCount: {
        textAlign: 'right',
        fontSize: 12,
        fontWeight: '600',
        color: '#94a3b8',
        marginTop: 8,
    },

    // Footer
    footer: {
        padding: 16,
        paddingBottom: Platform.OS === 'ios' ? 32 : 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
    },
    submitBtn: {
        backgroundColor: '#4f46e5',
        borderRadius: 28,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
    },
    submitBtnDisabled: {
        backgroundColor: '#94a3b8',
        shadowOpacity: 0,
        elevation: 0,
    },
    submitBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
        letterSpacing: 0.5,
    }
});
