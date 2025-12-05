import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

export const generateGujaratiMeal = action({
  args: {
    proteinTarget: v.number(),
    calorieTarget: v.number(),
    mealType: v.union(v.literal("breakfast"), v.literal("lunch"), v.literal("dinner"), v.literal("snack")),
    dietaryRestrictions: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args): Promise<any> => {
    const prompt = `Generate a high-protein Gujarati vegetarian recipe for ${args.mealType} with the following requirements:
    - Target protein: ${args.proteinTarget}g
    - Target calories: ${args.calorieTarget}
    - Must be vegetarian (no eggs, no meat, no fish)
    - Traditional Gujarati cuisine
    - High protein ingredients like paneer, dal, quinoa, chickpeas, etc.
    ${args.dietaryRestrictions ? `- Dietary restrictions: ${args.dietaryRestrictions.join(', ')}` : ''}
    
    Please provide:
    1. Recipe title in English
    2. Brief description
    3. Detailed ingredients list with quantities and protein content per ingredient
    4. Step-by-step cooking instructions
    5. Cooking time in minutes
    6. Number of servings
    7. Total protein and calories
    8. Difficulty level (Easy/Medium/Hard)
    9. Relevant tags (gujarati, high-protein, vegetarian, etc.)
    
    Format the response as JSON with the following structure:
    {
      "title": "Recipe Name",
      "description": "Brief description",
      "ingredients": [{"name": "ingredient", "quantity": "amount", "protein": number}],
      "instructions": ["step 1", "step 2"],
      "cookingTime": number,
      "servings": number,
      "totalProtein": number,
      "calories": number,
      "difficulty": "Easy|Medium|Hard",
      "tags": ["gujarati", "high-protein", "vegetarian"]
    }`;

    try {
      const response = await fetch(`${process.env.CONVEX_OPENAI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.CONVEX_OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4.1-nano",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Parse the JSON response
      const recipeData = JSON.parse(content);
      
      // Create the recipe in the database
      const recipeId: any = await ctx.runMutation(api.recipes.createRecipe, {
        title: recipeData.title,
        description: recipeData.description,
        ingredients: recipeData.ingredients,
        instructions: recipeData.instructions,
        cookingTime: recipeData.cookingTime,
        servings: recipeData.servings,
        totalProtein: recipeData.totalProtein,
        calories: recipeData.calories,
        difficulty: recipeData.difficulty,
        tags: recipeData.tags,
      });

      // Mark as AI generated
      await ctx.runMutation(api.recipes.markAsAIGenerated, { recipeId });

      return { recipeId, ...recipeData };
    } catch (error) {
      console.error("Error generating recipe:", error);
      throw new Error("Failed to generate recipe. Please try again.");
    }
  },
});

export const generateMealPlan = action({
  args: {
    proteinTarget: v.number(),
    calorieTarget: v.number(),
    days: v.number(),
  },
  handler: async (ctx, args): Promise<any> => {
    const meals = [];
    const dailyProtein = args.proteinTarget;
    const dailyCalories = args.calorieTarget;

    // Distribute protein and calories across meals
    const mealDistribution = {
      breakfast: { protein: dailyProtein * 0.25, calories: dailyCalories * 0.25 },
      lunch: { protein: dailyProtein * 0.35, calories: dailyCalories * 0.35 },
      dinner: { protein: dailyProtein * 0.3, calories: dailyCalories * 0.3 },
      snack: { protein: dailyProtein * 0.1, calories: dailyCalories * 0.1 },
    };

    for (let day = 0; day < args.days; day++) {
      const dayMeals = [];
      
      for (const [mealType, targets] of Object.entries(mealDistribution)) {
        try {
          const recipe: any = await ctx.runAction(api.aiRecipes.generateGujaratiMeal, {
            proteinTarget: Math.round(targets.protein),
            calorieTarget: Math.round(targets.calories),
            mealType: mealType as "breakfast" | "lunch" | "dinner" | "snack",
          });
          
          dayMeals.push({
            type: mealType,
            recipe,
          });
        } catch (error) {
          console.error(`Error generating ${mealType} for day ${day + 1}:`, error);
        }
      }
      
      meals.push({
        day: day + 1,
        meals: dayMeals,
      });
    }

    return meals;
  },
});
