
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");

const {
    createClaim,
    getOwnerClaims,
    updateClaimStatus
} = require("../controllers/claim.controller");

// Submit claim request
router.post("/create", authMiddleware, createClaim);

// Get claims received by logged-in owner
router.get("/my-requests", authMiddleware, getOwnerClaims);

// Accept or reject claim
router.patch("/:claimId/status", authMiddleware, updateClaimStatus);

module.exports = router;
