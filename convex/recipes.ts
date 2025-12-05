import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api, internal } from "./_generated/api";

export const createRecipe = mutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("recipes", {
      ...args,
      authorId: userId,
      isAIGenerated: false,
      likesCount: 0,
      sharesCount: 0,
      commentsCount: 0,
    });
  },
});

export const getRecipes = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const recipes = await ctx.db
      .query("recipes")
      .order("desc")
      .take(args.limit || 20);

    return await Promise.all(
      recipes.map(async (recipe) => {
        const author = await ctx.db.get(recipe.authorId);
        const authorProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", recipe.authorId))
          .unique();

        return {
          ...recipe,
          author: {
            name: authorProfile?.name || author?.name || "Unknown",
            avatar: authorProfile?.avatar,
          },
          imageUrl: recipe.image ? await ctx.storage.getUrl(recipe.image) : null,
        };
      })
    );
  },
});

export const getRecipe = query({
  args: { id: v.id("recipes") },
  handler: async (ctx, args) => {
    const recipe = await ctx.db.get(args.id);
    if (!recipe) return null;

    const author = await ctx.db.get(recipe.authorId);
    const authorProfile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", recipe.authorId))
      .unique();

    return {
      ...recipe,
      author: {
        name: authorProfile?.name || author?.name || "Unknown",
        avatar: authorProfile?.avatar,
      },
      imageUrl: recipe.image ? await ctx.storage.getUrl(recipe.image) : null,
    };
  },
});

export const likeRecipe = mutation({
  args: { recipeId: v.id("recipes") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("recipeLikes")
      .withIndex("by_recipe_user", (q) =>
        q.eq("recipeId", args.recipeId).eq("userId", userId)
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      
      const recipe = await ctx.db.get(args.recipeId);
      if (recipe) {
        await ctx.db.patch(args.recipeId, {
          likesCount: Math.max(0, recipe.likesCount - 1),
        });
      }
    } else {
      await ctx.db.insert("recipeLikes", {
        recipeId: args.recipeId,
        userId,
      });

      const recipe = await ctx.db.get(args.recipeId);
      if (recipe) {
        await ctx.db.patch(args.recipeId, {
          likesCount: recipe.likesCount + 1,
        });
      }
    }
  },
});

export const isRecipeLiked = query({
  args: { recipeId: v.id("recipes") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;

    const like = await ctx.db
      .query("recipeLikes")
      .withIndex("by_recipe_user", (q) =>
        q.eq("recipeId", args.recipeId).eq("userId", userId)
      )
      .unique();

    return !!like;
  },
});

export const addComment = mutation({
  args: {
    recipeId: v.id("recipes"),
    content: v.string(),
    parentId: v.optional(v.id("recipeComments")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.insert("recipeComments", {
      recipeId: args.recipeId,
      userId,
      content: args.content,
      parentId: args.parentId,
    });

    const recipe = await ctx.db.get(args.recipeId);
    if (recipe) {
      await ctx.db.patch(args.recipeId, {
        commentsCount: recipe.commentsCount + 1,
      });
    }
  },
});

export const getComments = query({
  args: { recipeId: v.id("recipes") },
  handler: async (ctx, args) => {
    const comments = await ctx.db
      .query("recipeComments")
      .withIndex("by_recipe", (q) => q.eq("recipeId", args.recipeId))
      .collect();

    return await Promise.all(
      comments.map(async (comment) => {
        const user = await ctx.db.get(comment.userId);
        const profile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", comment.userId))
          .unique();

        return {
          ...comment,
          author: {
            name: profile?.name || user?.name || "Unknown",
            avatar: profile?.avatar,
          },
        };
      })
    );
  },
});

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const markAsAIGenerated = mutation({
  args: { recipeId: v.id("recipes") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.recipeId, {
      isAIGenerated: true,
    });
  },
});

export const searchRecipes = query({
  args: {
    query: v.string(),
    tags: v.optional(v.array(v.string())),
    difficulty: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    let searchQuery = ctx.db
      .query("recipes")
      .withSearchIndex("search_recipes", (q) => q.search("title", args.query));

    if (args.difficulty) {
      searchQuery = searchQuery.filter((q) => q.eq(q.field("difficulty"), args.difficulty));
    }

    const recipes = await searchQuery.take(20);

    // Filter by tags in JavaScript if needed
    let filteredRecipes = recipes;
    if (args.tags && args.tags.length > 0) {
      filteredRecipes = recipes.filter(recipe => 
        args.tags!.some(tag => recipe.tags.includes(tag))
      );
    }

    return await Promise.all(
      filteredRecipes.map(async (recipe) => {
        const author = await ctx.db.get(recipe.authorId);
        const authorProfile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", recipe.authorId))
          .unique();

        return {
          ...recipe,
          author: {
            name: authorProfile?.name || author?.name || "Unknown",
            avatar: authorProfile?.avatar,
          },
          imageUrl: recipe.image ? await ctx.storage.getUrl(recipe.image) : null,
        };
      })
    );
  },
});
