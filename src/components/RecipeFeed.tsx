import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { RecipeCard } from "./RecipeCard";

export function RecipeFeed() {
  const recipes = useQuery(api.recipes.getRecipes, { limit: 20 });

  if (recipes === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  if (recipes.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">🍛</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No recipes yet</h3>
        <p className="text-gray-600 mb-6">Be the first to share a delicious Gujarati recipe!</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Recipe Feed</h1>
        <p className="text-gray-600">Discover amazing high-protein Gujarati recipes</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {recipes.map((recipe) => (
          <RecipeCard key={recipe._id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}
