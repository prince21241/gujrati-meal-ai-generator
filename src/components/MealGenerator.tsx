import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function MealGenerator() {
  const [formData, setFormData] = useState({
    proteinTarget: 25,
    calorieTarget: 400,
    mealType: "lunch" as "breakfast" | "lunch" | "dinner" | "snack",
    dietaryRestrictions: [] as string[],
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<any>(null);

  const generateMeal = useAction(api.aiRecipes.generateGujaratiMeal);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const recipe = await generateMeal({
        proteinTarget: formData.proteinTarget,
        calorieTarget: formData.calorieTarget,
        mealType: formData.mealType,
        dietaryRestrictions: formData.dietaryRestrictions.length > 0 ? formData.dietaryRestrictions : undefined,
      });
      
      setGeneratedRecipe(recipe);
      toast.success("Recipe generated successfully!");
    } catch (error) {
      toast.error("Failed to generate recipe. Please try again.");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleDietaryRestriction = (restriction: string) => {
    setFormData(prev => ({
      ...prev,
      dietaryRestrictions: prev.dietaryRestrictions.includes(restriction)
        ? prev.dietaryRestrictions.filter(r => r !== restriction)
        : [...prev.dietaryRestrictions, restriction]
    }));
  };

  const dietaryOptions = [
    "Gluten-free",
    "Dairy-free", 
    "Nut-free",
    "Low-sodium",
    "Sugar-free"
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Meal Generator</h1>
        <p className="text-gray-600">Generate personalized high-protein Gujarati recipes using AI</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Meal Preferences</h2>
          
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Protein Target (grams)
              </label>
              <input
                type="number"
                min="10"
                max="100"
                value={formData.proteinTarget}
                onChange={(e) => setFormData(prev => ({ ...prev, proteinTarget: parseInt(e.target.value) || 25 }))}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
              <p className="text-sm text-gray-500 mt-1">Recommended: 20-30g per meal</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Calorie Target
              </label>
              <input
                type="number"
                min="200"
                max="1000"
                value={formData.calorieTarget}
                onChange={(e) => setFormData(prev => ({ ...prev, calorieTarget: parseInt(e.target.value) || 400 }))}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Meal Type
              </label>
              <select
                value={formData.mealType}
                onChange={(e) => setFormData(prev => ({ ...prev, mealType: e.target.value as any }))}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Dietary Restrictions (Optional)
              </label>
              <div className="space-y-2">
                {dietaryOptions.map((option) => (
                  <label key={option} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.dietaryRestrictions.includes(option)}
                      onChange={() => toggleDietaryRestriction(option)}
                      className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full px-6 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isGenerating ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Generating Recipe...
                </div>
              ) : (
                "Generate Recipe"
              )}
            </button>
          </div>
        </div>

        {generatedRecipe && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Generated Recipe</h2>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">{generatedRecipe.title}</h3>
                <p className="text-gray-600 text-sm mt-1">{generatedRecipe.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="font-semibold text-orange-600">{generatedRecipe.totalProtein}g</div>
                  <div className="text-gray-500">Protein</div>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="font-semibold text-blue-600">{generatedRecipe.calories}</div>
                  <div className="text-gray-500">Calories</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="font-semibold text-green-600">{generatedRecipe.cookingTime}m</div>
                  <div className="text-gray-500">Cook Time</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Ingredients:</h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  {generatedRecipe.ingredients?.map((ingredient: any, index: number) => (
                    <li key={index} className="flex justify-between">
                      <span>{ingredient.name} - {ingredient.quantity}</span>
                      {ingredient.protein > 0 && (
                        <span className="text-orange-600 font-medium">{ingredient.protein}g protein</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Instructions:</h4>
                <ol className="space-y-2 text-sm text-gray-700">
                  {generatedRecipe.instructions?.map((instruction: string, index: number) => (
                    <li key={index} className="flex gap-2">
                      <span className="flex-shrink-0 w-5 h-5 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </span>
                      <span>{instruction}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-wrap gap-1 pt-2">
                {generatedRecipe.tags?.map((tag: string) => (
                  <span
                    key={tag}
                    className="px-2 py-1 bg-orange-50 text-orange-700 text-xs rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
