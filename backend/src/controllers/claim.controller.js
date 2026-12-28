
const claimmodel = require("../models/claim.model");
const itemmodel = require("../models/item.model");
const mongoose = require("mongoose");

// CREATE CLAIM REQUEST
async function createClaim(req, res) {
    try {
        const { itemId, message } = req.body;

        if (!itemId || !message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Item ID and message are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        if (message.trim().length < 10 || message.trim().length > 500) {
            return res.status(400).json({
                success: false,
                message: "Message must be between 10 and 500 characters"
            });
        }

        const item = await itemmodel.findById(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        if (item.isResolved) {
            return res.status(400).json({
                success: false,
                message: "Item is already resolved"
            });
        }

        if (item.user.toString() === req.user.toString()) {
            return res.status(403).json({
                success: false,
                message: "You cannot claim your own item"
            });
        }

        const existingClaim = await claimmodel.findOne({
            item: itemId,
            requester: req.user,
            status: "pending"
        });

        if (existingClaim) {
            return res.status(409).json({
                success: false,
                message: "You already have a pending claim"
            });
        }

        const claim = await claimmodel.create({
            item: itemId,
            requester: req.user,
            owner: item.user,
            message: message.trim()
        });

        return res.status(201).json({
            success: true,
            message: "Claim request submitted successfully",
            claim
        });

    } catch (error) {
        console.error("CREATE CLAIM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

// GET CLAIM REQUESTS RECEIVED BY OWNER
async function getOwnerClaims(req, res) {
    try {
        const claims = await claimmodel.find({
            owner: req.user
        })
        .populate("requester", "username email")
        .populate("item", "title type location isResolved")
        .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });

    } catch (error) {
        console.error("GET OWNER CLAIMS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

// ACCEPT OR REJECT CLAIM
async function updateClaimStatus(req, res) {
    try {
        const { claimId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(claimId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim ID"
            });
        }

        if (!["accepted", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be accepted or rejected"
            });
        }

        const claim = await claimmodel.findById(claimId);

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        if (claim.owner.toString() !== req.user.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not the item owner"
            });
        }

        if (claim.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This claim has already been processed"
            });
        }

        if (status === "accepted") {
            const item = await itemmodel.findById(claim.item);

            if (!item || item.isResolved) {
                return res.status(400).json({
                    success: false,
                    message: "Item is unavailable or already resolved"
                });
            }

            item.isResolved = true;
            await item.save();
        }

        claim.status = status;
        await claim.save();

        return res.status(200).json({
            success: true,
            message: `Claim ${status} successfully`,
            claim
        });

    } catch (error) {
        console.error("UPDATE CLAIM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

module.exports = {
    createClaim,
    getOwnerClaims,
    updateClaimStatus
};
