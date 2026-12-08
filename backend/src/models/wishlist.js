import mongoose from "mongoose";

const wishlistSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        targetType: {
            type: String,
            enum: ["destination", "hotel", "tour"],
            required: true,
        },
        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },
    },
    { timestamps: true },
);

wishlistSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

export const Wishlist =
    mongoose.models.Wishlist || mongoose.model("Wishlist", wishlistSchema);