
const express = require("express");
const authroutes = require("./routes/auth.route");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const claimRoutes = require("./routes/claim.route");

const app = express();

app.use(express.json());
app.use(cookieParser());

const allowedOrigins = [
    "http://localhost:5173",
    "https://lost-and-found-bkx5.vercel.app"
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true
}));

app.use("/api/auth", authroutes);
app.use("/api/claims", claimRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Lost & Found API is running"
    });
});

module.exports = app;
