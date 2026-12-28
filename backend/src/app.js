
const express = require("express");
const authroutes = require("./routes/auth.route");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const claimRoutes = require("./routes/claim.route");

const app = express();

// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    "https://lost-and-found-bkx5.vercel.app"
];

// CORS configuration
app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Lost & Found API is running",
        status: "Live"
    });
});

// API routes
app.use("/api/auth", authroutes);
app.use("/api/claims", claimRoutes);

// Error handler
app.use((err, req, res, next) => {
    console.error("API Error:", err.message);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

module.exports = app;
