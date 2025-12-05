import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { useState } from "react";
import { RecipeFeed } from "./components/RecipeFeed";
import { CreateRecipe } from "./components/CreateRecipe";
import { Profile } from "./components/Profile";
import { Messages } from "./components/Messages";
import { MealGenerator } from "./components/MealGenerator";
import { Search } from "./components/Search";

export default function App() {
  const [activeTab, setActiveTab] = useState("feed");

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center gap-8">
            <h2 className="text-2xl font-bold text-orange-600">🍛 GujaratiMeals</h2>
            <Authenticated>
              <nav className="flex gap-6">
                <button
                  onClick={() => setActiveTab("feed")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "feed"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  Feed
                </button>
                <button
                  onClick={() => setActiveTab("create")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "create"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  Create
                </button>
                <button
                  onClick={() => setActiveTab("generate")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "generate"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  AI Generator
                </button>
                <button
                  onClick={() => setActiveTab("search")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "search"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  Search
                </button>
                <button
                  onClick={() => setActiveTab("messages")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "messages"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  Messages
                </button>
                <button
                  onClick={() => setActiveTab("profile")}
                  className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeTab === "profile"
                      ? "bg-orange-100 text-orange-700"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  Profile
                </button>
              </nav>
            </Authenticated>
          </div>
          <SignOutButton />
        </div>
      </header>

      <main className="flex-1">
        <Content activeTab={activeTab} />
      </main>
      <Toaster />
    </div>
  );
}

function Content({ activeTab }: { activeTab: string }) {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Welcome to GujaratiMeals
            </h1>
            <p className="text-xl text-gray-600 mb-2">
              Discover high-protein Gujarati vegetarian recipes
            </p>
            <p className="text-gray-500">
              Perfect for muscle building and healthy living
            </p>
          </div>
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        {activeTab === "feed" && <RecipeFeed />}
        {activeTab === "create" && <CreateRecipe />}
        {activeTab === "generate" && <MealGenerator />}
        {activeTab === "search" && <Search />}
        {activeTab === "messages" && <Messages />}
        {activeTab === "profile" && <Profile />}
      </Authenticated>
    </div>
  );
}
