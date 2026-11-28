import { Alert, Platform } from 'react-native';

const customAlert = (title, message, buttons) => {
    if (Platform.OS === 'web') {
        const fullMessage = title ? `${title}\n\n${message}` : message;
        if (buttons && buttons.length > 0) {
            // Find the main action button
            const okBtn = buttons.find(b => 
                b.text === 'OK' || 
                b.text === 'Đồng ý' || 
                b.text === 'Xóa' || 
                b.text === 'Đăng nhập ngay' || 
                b.text === 'Đăng ký ngay' || 
                b.text === 'Thử lại' || 
                b.text === 'Lưu'
            ) || buttons[buttons.length - 1]; // Fallback to last button
            
            // If there's a cancel button, use window.confirm
            if (buttons.length > 1) {
                const confirmed = window.confirm(fullMessage);
                if (confirmed && okBtn && okBtn.onPress) {
                    okBtn.onPress();
                } else if (!confirmed) {
                    const cancelBtn = buttons.find(b => b.text === 'Hủy' || b.style === 'cancel');
                    if (cancelBtn && cancelBtn.onPress) cancelBtn.onPress();
                }
            } else {
                // Only 1 button, use window.alert then execute action
                window.alert(fullMessage);
                if (okBtn && okBtn.onPress) okBtn.onPress();
            }
        } else {
            // No buttons
            window.alert(fullMessage);
        }
    } else {
        Alert.alert(title, message, buttons);
    }
};

export default customAlert;
