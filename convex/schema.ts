import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // User profiles
  profiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    bio: v.optional(v.string()),
    avatar: v.optional(v.id("_storage")),
    fitnessGoals: v.optional(v.string()),
    dietaryPreferences: v.optional(v.array(v.string())),
    followersCount: v.number(),
    followingCount: v.number(),
  }).index("by_user", ["userId"]),

  // Recipes
  recipes: defineTable({
    title: v.string(),
    description: v.string(),
    ingredients: v.array(v.object({
      name: v.string(),
      quantity: v.string(),
      protein: v.optional(v.number()),
    })),
    instructions: v.array(v.string()),
    cookingTime: v.number(),
    servings: v.number(),
    totalProtein: v.number(),
    calories: v.number(),
    difficulty: v.union(v.literal("Easy"), v.literal("Medium"), v.literal("Hard")),
    tags: v.array(v.string()),
    image: v.optional(v.id("_storage")),
    authorId: v.id("users"),
    isAIGenerated: v.boolean(),
    likesCount: v.number(),
    sharesCount: v.number(),
    commentsCount: v.number(),
  })
    .index("by_author", ["authorId"])
    .index("by_protein", ["totalProtein"])
    .searchIndex("search_recipes", {
      searchField: "title",
      filterFields: ["tags", "difficulty"],
    }),

  // Recipe likes
  recipeLikes: defineTable({
    recipeId: v.id("recipes"),
    userId: v.id("users"),
  })
    .index("by_recipe", ["recipeId"])
    .index("by_user", ["userId"])
    .index("by_recipe_user", ["recipeId", "userId"]),

  // Recipe comments
  recipeComments: defineTable({
    recipeId: v.id("recipes"),
    userId: v.id("users"),
    content: v.string(),
    parentId: v.optional(v.id("recipeComments")),
  })
    .index("by_recipe", ["recipeId"])
    .index("by_user", ["userId"])
    .index("by_parent", ["parentId"]),

  // User follows
  follows: defineTable({
    followerId: v.id("users"),
    followingId: v.id("users"),
  })
    .index("by_follower", ["followerId"])
    .index("by_following", ["followingId"])
    .index("by_follower_following", ["followerId", "followingId"]),

  // Direct messages
  conversations: defineTable({
    participants: v.array(v.id("users")),
    lastMessageTime: v.number(),
  }).index("by_participants", ["participants"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
    messageType: v.union(v.literal("text"), v.literal("recipe")),
    recipeId: v.optional(v.id("recipes")),
  }).index("by_conversation", ["conversationId"]),

  // Meal plans
  mealPlans: defineTable({
    userId: v.id("users"),
    name: v.string(),
    targetProtein: v.number(),
    targetCalories: v.number(),
    meals: v.array(v.object({
      type: v.union(v.literal("breakfast"), v.literal("lunch"), v.literal("dinner"), v.literal("snack")),
      recipeId: v.id("recipes"),
    })),
    date: v.string(),
  }).index("by_user_date", ["userId", "date"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
