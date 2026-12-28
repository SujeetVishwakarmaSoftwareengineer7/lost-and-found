// server creation
const express = require("express")
const authroutes = require("./routes/auth.route")
const cookieParser = require("cookie-parser");
const cors = require("cors");
const claimRoutes = require("./routes/claim.route");


const app = express();

//middlewares
app.use(express.json());
app.use(cookieParser())

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use("/api/auth", authroutes)
app.use("/api/claims", claimRoutes);

module.exports = app;