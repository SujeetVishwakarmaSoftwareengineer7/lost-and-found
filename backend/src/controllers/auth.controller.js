const usermodel = require("../models/user.model.js");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const itemmodel = require("../models/item.model")
const mongoose = require("mongoose");
const claimmodel = require("../models/claim.model");


// =========================
// REGISTER USER
// =========================
async function registeruser(req, res) {
    try {
        const { username, email, password } = req.body;

        // 1. Validate fields
        if (!username || !email || !password) {
            return res.status(400).json({
                message: "Username, email and password are required"
            });
        }

        // 2. Check existing user
        const existinguser = await usermodel.findOne({ email });

        if (existinguser) {
            return res.status(409).json({
                message: "User already exists"
            });
        }

        // 3. Hash password
        const hashpassword = await bcrypt.hash(password, 10);

        // 4. Create user
        const user = await usermodel.create({
            username,
            email,
            password: hashpassword
        });

        // 5. Generate JWT
        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // 6. Set cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 10 * 24 * 60 * 60 * 1000
        });

        // 7. Send response
        return res.status(201).json({
            message: "User registered successfully",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (err) {
        console.error("Register Error:", err);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}
// =========================
// LOGIN USER
// =========================
async function loginUser(req, res) {
    try {
        const { email, password } = req.body;

        // 1. Validate fields
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // 2. Find user
        const user = await usermodel.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 3. Compare password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // 4. Generate JWT
        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "10d" }
        );

        // 5. Set cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 10 * 24 * 60 * 60 * 1000
        });

        // 6. Send response
        return res.status(200).json({
            message: "User login successful",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (err) {
        console.error("Login Error:", err);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

// GET logging USERS 
async function getme(req, res)  {
    try {
        const user = await usermodel
            .findById(req.user)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "User fetched successfully",
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch user",
            error: error.message
        });
    }
};

// LOGOUT controllers 
async function logout(req, res) {
    
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        })
        res.status(201).json({
            success: "true",
            message:"logout successfully"
        })
    } catch (error) {
        res.status(500({
            success: "false",
            message:" internal server eror"
        }))
    }
}

// item  created

async function CreateItem(req, res) {
    try {
        const { type, title, location, secretquestion } = req.body;

        // 1. Validate fields
        if (!type || !title || !location || !secretquestion) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // 2. Create item
        const item = await itemmodel.create({
            type,
            title,
            location,
            secretquestion,
            user: req.user
        });

        // 3. Send response
        return res.status(201).json({
            success: true,
            message: "Item created successfully",
            item
        });

    } catch (error) {
        console.log("CREATE ITEM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}


// get all items 
async function GetAllItem(req, res) {
    try {
        const items = await itemmodel.find()
  .select("-secretquestion")
  .populate("user", "username")
  .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            items
        });

    } catch (error) {
        console.error("GET ALL ITEMS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

async function ReSolveItem(req, res) {
    try {
        const { id } = req.params;

        // 1. Check valid item ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        // 2. Find item
        const item = await itemmodel.findById(id);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        // 3. Check authenticated user
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Please login first"
            });
        }

        // 4. Check item owner
        if (!item.user) {
            return res.status(400).json({
                success: false,
                message: "Item has no owner assigned"
            });
        }

        if (item.user.toString() !== req.user.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to resolve this item"
            });
        }

        // 5. Check already resolved
        if (item.isResolved) {
            return res.status(400).json({
                success: false,
                message: "Item is already resolved"
            });
        }

        // 6. Update item
        item.isResolved = true;
        await item.save();

        // 7. Response
        return res.status(200).json({
            success: true,
            message: "Item resolved successfully",
            item
        });

    } catch (error) {
        console.log("RESOLVE ITEM ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
module.exports = {
    registeruser,
    loginUser,
    getme,
    logout,
    CreateItem,
    GetAllItem,
    ReSolveItem,
};
