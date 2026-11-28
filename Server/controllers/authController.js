const { User, Op } = require('../models');
const jwt = require('jsonwebtoken');
const emailService = require('../services/emailService');

const SECRET_KEY = "SECRET_KEY_A04";

const register = async (req, res) => {
    try {
        const { password } = req.body; const username = req.body.username?.trim(); const email = req.body.email?.trim();

        // 1. Kiểm tra xem đã có tài khoản nào ĐÃ XÁC MINH sử dụng username hoặc email này chưa
        const verifiedUser = await User.findOne({
            where: {
                isVerified: true,
                [Op.or]: [{ username }, { email }]
            }
        });

        if (verifiedUser) {
            if (verifiedUser.username === username) {
                return res.status(400).json({ message: "Tài khoản đã tồn tại" });
            }
            return res.status(400).json({ message: "Email đã được sử dụng" });
        }

        // 2. Xóa tất cả các bản ghi CHƯA XÁC MINH bị trùng username hoặc email
        // Điều này giúp dọn dẹp các yêu cầu đăng ký bị bỏ dở (tắt app, không nhập OTP)
        await User.destroy({
            where: {
                isVerified: false,
                [Op.or]: [{ username }, { email }]
            }
        });

        // 3. Tạo tài khoản mới (ở trạng thái chưa xác minh)
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        await User.create({
            username,
            password, // thực tế nên hash pass với bcrypt
            email,
            avatar: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
            isVerified: false,
            verifyOtp: otp,
            points: 0,
        });

        emailService.sendOTPEmail(email, otp, 'Xác minh tài khoản');

        res.json({
            message: `Đăng ký thành công! Đã gửi mã OTP đến email ${email}. Vui lòng kiểm tra hộp thư của bạn.`,
            requiresVerification: true
        });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
};

const login = async (req, res) => {
    try {
        const { password } = req.body; const username = req.body.username?.trim();
        console.log(`[LOGIN ATTEMPT] username: '${username}', password: '${password}'`);
        const user = await User.findOne({ where: { username } });
        
        if (!user) {
            console.log(`[LOGIN FAILED] User not found`);
            return res.status(401).json({ message: "Sai tài khoản hoặc mật khẩu" });
        }

        const isValid = await user.validPassword(password);
        if (!isValid) {
            console.log(`[LOGIN FAILED] Invalid password for user ${username}`);
            return res.status(401).json({ message: "Sai tài khoản hoặc mật khẩu" });
        }

        if (user.isVerified === false) {
            return res.json({
                requiresVerification: true,
                message: "Vui lòng đăng ký lại và sử dụng đúng email đã đăng ký trước đó"
            });
        }

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role || 'customer' }, SECRET_KEY);
        res.json({ token, user, role: user.role || 'customer' });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
};

const verifyAccount = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ where: { email } });

        if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản với email này" });
        if (user.isVerified) return res.json({ message: "Tài khoản đã được xác minh trước đó", requiresVerification: false });
        if (user.verifyOtp !== otp) return res.status(400).json({ message: "Mã OTP không đúng" });

        user.isVerified = true;
        user.verifyOtp = null;
        await user.save();
        res.json({ message: "Xác minh tài khoản thành công!", requiresVerification: false });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản với email này" });
        if (!user.isVerified) return res.status(400).json({ message: "Tài khoản chưa được xác minh, vui lòng xác minh trước." });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.resetOtp = otp;
        await user.save();

        emailService.sendOTPEmail(email, otp, 'Khôi phục mật khẩu');

        res.json({ message: `Đã gửi mã OTP đến ${email}. Vui lòng kiểm tra hộp thư của bạn!` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;
        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(404).json({ message: "Không tìm thấy tài khoản với email này" });
        if (!user.isVerified) return res.json({ requiresVerification: true, message: "Tài khoản chưa được xác minh." });
        if (!user.resetOtp || user.resetOtp !== otp) return res.status(400).json({ message: "Mã OTP không đúng hoặc đã hết hạn" });

        user.password = newPassword;
        user.resetOtp = null;
        await user.save();
        res.json({ message: "Đổi mật khẩu thành công!" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    register,
    login,
    verifyAccount,
    forgotPassword,
    resetPassword,
    SECRET_KEY
};
