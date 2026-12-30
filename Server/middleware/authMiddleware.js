import { getAuth, clerkClient } from "@clerk/express";
import User from "../models/User.js";

// 1. Verifies Clerk session token and syncs user with MongoDB
export const protect = async (req, res, next) => {
  try {
    const { userId: clerkId } = getAuth(req);

    if (!clerkId) {
      return res.status(401).json({ message: "Not authorized. Please sign in." });
    }

    // Fast path: user already synced in MongoDB
    let dbUser = await User.findOne({ clerkId });

    // Always check Clerk metadata if user isn't synced yet
    if (!dbUser) {
      const clerkUser = await clerkClient.users.getUser(clerkId);
      const email =
        clerkUser.emailAddresses?.[0]?.emailAddress?.toLowerCase() || "";
      const name =
        `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
        email.split("@")[0] ||
        "User";
      const avatar = clerkUser.imageUrl || "";
      const clerkRole =
        clerkUser.publicMetadata?.role === "admin" ? "admin" : "user";

      // If this email already existed from earlier local auth, link it instead of failing
      dbUser = await User.findOne({ email });
      if (dbUser) {
        dbUser.clerkId = clerkId;
        dbUser.avatar = avatar;
        if (clerkRole === "admin") dbUser.role = "admin";
        await dbUser.save();
      } else {
        dbUser = await User.create({
          clerkId,
          name,
          email,
          avatar,
          authProvider: "clerk",
          role: clerkRole,
        });
      }
    }

    // Keeps your existing controllers working with req.userId as a MongoDB ObjectId!
    req.userId = dbUser._id;
    req.user = dbUser;
    next();
  } catch (error) {
    console.error("Clerk auth middleware error:", error.message);
    return res.status(401).json({ message: "Invalid or expired session." });
  }
};

// 2. Verifies Admin Role (supports both Clerk publicMetadata and MongoDB role)
export const adminOnly = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized." });
    }

    // If not admin in DB yet, double-check Clerk publicMetadata in case you just promoted them
    if (req.user.role !== "admin" && req.user.clerkId) {
      const clerkUser = await clerkClient.users.getUser(req.user.clerkId);
      if (clerkUser.publicMetadata?.role === "admin") {
        req.user.role = "admin";
        await req.user.save();
      }
    }

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }

    next();
  } catch (error) {
    return res.status(500).json({ message: "Error verifying admin privileges." });
  }
};