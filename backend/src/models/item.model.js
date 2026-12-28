const mongoose = require("mongoose");

const itemschema = new mongoose.Schema({
    type: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    secretquestion: {
        type: String,
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },
    isResolved: {
    type: Boolean,
    default: false
}
}, { timestamps: true });

const itemmodel = mongoose.model("item", itemschema);

module.exports = itemmodel;