import { Router } from "express";
import {
  addToWishlist,
  getMyWishlist,
  removeFromWishlist,
} from "../controllers/wishlist.js";
import { requireFirebaseAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireFirebaseAuth, getMyWishlist);
router.post("/", requireFirebaseAuth, addToWishlist);
router.delete("/", requireFirebaseAuth, removeFromWishlist);
router.delete("/:wishlistId", requireFirebaseAuth, removeFromWishlist);

export default router;
