import mongoose from "mongoose";
import { Wishlist } from "../models/wishlist.js";
import { User } from "../models/user.js";

const wishlistTargetTypes = ["destination", "hotel", "tour"];

const getMongoUserId = async (req) => {
  if (req.user?._id) {
    return req.user._id;
  }

  if (!req.user?.uid) {
    return null;
  }

  const user = await User.findOne({ firebaseUid: req.user.uid }).select("_id");
  return user?._id ?? null;
};

const isValidTarget = (targetType, targetId) => {
  return (
    wishlistTargetTypes.includes(targetType) &&
    typeof targetId === "string" &&
    mongoose.Types.ObjectId.isValid(targetId)
  );
};

export const addToWishlist = async (req, res, next) => {
  const { targetType, targetId } = req.body ?? {};

  if (!targetType || !targetId) {
    return res.status(400).json({
      status: false,
      message: "targetType and targetId are required.",
    });
  }

  if (!isValidTarget(targetType, targetId)) {
    return res.status(400).json({
      status: false,
      message: "targetType or targetId is invalid.",
    });
  }

  try {
    const userId = await getMongoUserId(req);
    if (!userId) {
      return res.status(404).json({
        status: false,
        message: "User profile not found. Sync your account before saving wishlist items.",
      });
    }

    const wishlistItem = await Wishlist.create({
      user: userId,
      targetType,
      targetId,
    });

    return res.status(201).json({ status: true, wishlistItem });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        status: false,
        message: "This item is already in your wishlist.",
      });
    }

    return next(error);
  }
};

export const getMyWishlist = async (req, res, next) => {
  try {
    const userId = await getMongoUserId(req);
    if (!userId) {
      return res.status(404).json({
        status: false,
        message: "User profile not found. Sync your account to view your wishlist.",
      });
    }

    const wishlist = await Wishlist.find({ user: userId }).sort({ createdAt: -1 });
    return res.status(200).json({ status: true, wishlist });
  } catch (error) {
    return next(error);
  }
};

export const removeFromWishlist = async (req, res, next) => {
  const wishlistId =
    req.params.wishlistId ??
    req.params.id ??
    req.query.wishlistId ??
    req.query.id ??
    req.body?.wishlistId ??
    req.body?.id;
  const targetType =
    req.params.targetType ?? req.query.targetType ?? req.body?.targetType;
  const targetId = req.params.targetId ?? req.query.targetId ?? req.body?.targetId;

  if (wishlistId && !mongoose.Types.ObjectId.isValid(wishlistId)) {
    return res.status(400).json({
      status: false,
      message: "wishlistId is invalid.",
    });
  }

  if (!wishlistId && (!targetType || !targetId)) {
    return res.status(400).json({
      status: false,
      message: "wishlistId or targetType and targetId are required.",
    });
  }

  if (!wishlistId && !isValidTarget(targetType, targetId)) {
    return res.status(400).json({
      status: false,
      message: "targetType or targetId is invalid.",
    });
  }

  try {
    const userId = await getMongoUserId(req);
    if (!userId) {
      return res.status(404).json({
        status: false,
        message: "User profile not found. Sync your account to manage your wishlist.",
      });
    }

    const filter = wishlistId
      ? { _id: wishlistId, user: userId }
      : { user: userId, targetType, targetId };
    const wishlistItem = await Wishlist.findOneAndDelete(filter);

    if (!wishlistItem) {
      return res.status(404).json({
        status: false,
        message: "Wishlist item not found.",
      });
    }

    return res.status(200).json({ status: true, wishlistItem });
  } catch (error) {
    return next(error);
  }
};
