
const jwt = require("jsonwebtoken");
const usermodel = require("../models/user.model");

async function authMiddleware(req, res, next) {
    try {
        // 1. Get token from cookie or Authorization header
        const authHeader = req.headers.authorization;

        const token =
            req.cookies?.token ||
            (authHeader && authHeader.startsWith("Bearer ")
                ? authHeader.split(" ")[1]
                : null);

        // 2. Check token
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token not found. Please login."
            });
        }

        // 3. Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // 4. Find user
        const user = await usermodel.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found. Please login again."
            });
        }

        // 5. Store user ID in request
        req.user = user._id;

        // 6. Continue
        next();

    } catch (error) {
        console.error("AUTH MIDDLEWARE ERROR:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}

module.exports = authMiddleware;
