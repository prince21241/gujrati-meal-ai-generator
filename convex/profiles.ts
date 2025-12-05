import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    return profile;
  },
});

export const createDefaultProfile = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) return existingProfile._id;

    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");

    return await ctx.db.insert("profiles", {
      userId,
      name: user.name || user.email || "User",
      followersCount: 0,
      followingCount: 0,
    });
  },
});

export const getProfile = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
  },
});

export const updateProfile = mutation({
  args: {
    name: v.string(),
    bio: v.optional(v.string()),
    fitnessGoals: v.optional(v.string()),
    dietaryPreferences: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (profile) {
      await ctx.db.patch(profile._id, args);
    } else {
      await ctx.db.insert("profiles", {
        userId,
        followersCount: 0,
        followingCount: 0,
        ...args,
      });
    }
  },
});

export const followUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) throw new Error("Not authenticated");

    if (currentUserId === args.userId) {
      throw new Error("Cannot follow yourself");
    }

    const existing = await ctx.db
      .query("follows")
      .withIndex("by_follower_following", (q) =>
        q.eq("followerId", currentUserId).eq("followingId", args.userId)
      )
      .unique();

    if (existing) {
      throw new Error("Already following this user");
    }

    await ctx.db.insert("follows", {
      followerId: currentUserId,
      followingId: args.userId,
    });

    // Update counts
    const followerProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", currentUserId))
      .unique();

    const followingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();

    if (followerProfile) {
      await ctx.db.patch(followerProfile._id, {
        followingCount: followerProfile.followingCount + 1,
      });
    }

    if (followingProfile) {
      await ctx.db.patch(followingProfile._id, {
        followersCount: followingProfile.followersCount + 1,
      });
    }
  },
});

export const unfollowUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) throw new Error("Not authenticated");

    const follow = await ctx.db
      .query("follows")
      .withIndex("by_follower_following", (q) =>
        q.eq("followerId", currentUserId).eq("followingId", args.userId)
      )
      .unique();

    if (!follow) {
      throw new Error("Not following this user");
    }

    await ctx.db.delete(follow._id);

    // Update counts
    const followerProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", currentUserId))
      .unique();

    const followingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();

    if (followerProfile) {
      await ctx.db.patch(followerProfile._id, {
        followingCount: Math.max(0, followerProfile.followingCount - 1),
      });
    }

    if (followingProfile) {
      await ctx.db.patch(followingProfile._id, {
        followersCount: Math.max(0, followingProfile.followersCount - 1),
      });
    }
  },
});

export const isFollowing = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) return false;

    const follow = await ctx.db
      .query("follows")
      .withIndex("by_follower_following", (q) =>
        q.eq("followerId", currentUserId).eq("followingId", args.userId)
      )
      .unique();

    return !!follow;
  },
});
