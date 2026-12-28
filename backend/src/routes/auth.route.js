
const express = require("express");

const {
    registeruser,
    loginUser,
    getme,
    logout,
    CreateItem,
    GetAllItem,
    ReSolveItem,
  

} = require("../controllers/auth.controller");

const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");

router.post("/register", registeruser);
router.post("/login", loginUser);
router.get("/me", authMiddleware, getme);
router.post("/logout", logout);
// Login required to create item
router.post("/createitem", authMiddleware, CreateItem);
// Public route to get all items
router.get("/getallitem", GetAllItem);
// Login required to resolve own item
router.patch("/resolveitem/:id", authMiddleware, ReSolveItem);




module.exports = router;
