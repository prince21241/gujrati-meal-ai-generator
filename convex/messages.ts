import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getOrCreateConversation = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if conversation already exists
    const conversations = await ctx.db.query("conversations").collect();
    const existingConversation = conversations.find(conv => 
      (conv.participants[0] === userId && conv.participants[1] === args.otherUserId) ||
      (conv.participants[0] === args.otherUserId && conv.participants[1] === userId)
    );

    if (existingConversation) {
      return existingConversation._id;
    }

    // Create new conversation
    return await ctx.db.insert("conversations", {
      participants: [userId, args.otherUserId],
      lastMessageTime: Date.now(),
    });
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
    messageType: v.union(v.literal("text"), v.literal("recipe")),
    recipeId: v.optional(v.id("recipes")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: userId,
      content: args.content,
      messageType: args.messageType,
      recipeId: args.recipeId,
    });

    // Update conversation last message time
    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });
  },
});

export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .order("asc")
      .collect();

    return await Promise.all(
      messages.map(async (message) => {
        const sender = await ctx.db.get(message.senderId);
        const senderProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", message.senderId))
          .unique();

        let recipe = null;
        if (message.recipeId) {
          recipe = await ctx.db.get(message.recipeId);
        }

        return {
          ...message,
          sender: {
            name: senderProfile?.name || sender?.name || "Unknown",
            avatar: senderProfile?.avatar,
          },
          recipe,
        };
      })
    );
  },
});

export const getConversations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const allConversations = await ctx.db.query("conversations").collect();
    const conversations = allConversations.filter(conv => 
      conv.participants.includes(userId)
    ).sort((a, b) => b.lastMessageTime - a.lastMessageTime);

    return await Promise.all(
      conversations.map(async (conversation) => {
        const otherUserId = conversation.participants.find(id => id !== userId);
        const otherUser = otherUserId ? await ctx.db.get(otherUserId) : null;
        const otherProfile = otherUserId
          ? await ctx.db
              .query("profiles")
              .withIndex("by_user", (q) => q.eq("userId", otherUserId))
              .unique()
          : null;

        const lastMessage = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q) => q.eq("conversationId", conversation._id))
          .order("desc")
          .first();

        return {
          ...conversation,
          otherUser: {
            id: otherUserId,
            name: otherProfile?.name || otherUser?.name || "Unknown",
            avatar: otherProfile?.avatar,
          },
          lastMessage,
        };
      })
    );
  },
});
