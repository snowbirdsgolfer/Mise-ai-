
import React, { useState, useRef } from 'react';
import { ChefHat, Camera, Search, Printer, Plus, Save, FileText, ArrowLeft, Loader2, Trash2, Sparkles, X, Repeat, DollarSign, Filter, ArrowUpDown, Image as ImageIcon, Eye, Edit2, Maximize2 } from 'lucide-react';
import { analyzeImage, getRecipeOptimization, getIngredientSubstitutions, analyzeRecipeCost } from '../services/geminiService';
import { Recipe, RecipeIngredient } from '../types';

export const RecipeManager: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([
    {
      id: '1',
      name: 'Signature Tomato Sauce',
      category: 'Sauces',
      ingredients: '5kg Roma Tomatoes\n200ml Olive Oil\n50g Garlic\nFresh Basil',
      ingredientsList: [
        { name: 'Roma Tomatoes', quantity: '5', unit: 'kg', cost: 10.00 },
        { name: 'Olive Oil', quantity: '200', unit: 'ml', cost: 1.50 },
        { name: 'Garlic', quantity: '50', unit: 'g', cost: 0.50 },
        { name: 'Fresh Basil', quantity: '1', unit: 'bunch', cost: 0.50 },
      ],
      instructions: '1. Blanch tomatoes and peel.\n2. Sauté garlic in olive oil.\n3. Simmer tomatoes for 4 hours.\n4. Add basil at the end.',
      cost: 12.50,
      imageUrl: 'https://images.unsplash.com/photo-1572449043416-55f4685c9bb7?auto=format&fit=crop&q=80&w=600'
    },
    {
      id: '2',
      name: 'Truffle Mushroom Risotto',
      category: 'Main Course',
      ingredients: '500g Arborio Rice\n200g Mushrooms\n50ml Truffle Oil\n1L Vegetable Stock',
      ingredientsList: [
        { name: 'Arborio Rice', quantity: '500', unit: 'g', cost: 2.00 },
        { name: 'Mushrooms', quantity: '200', unit: 'g', cost: 3.00 },
        { name: 'Truffle Oil', quantity: '50', unit: 'ml', cost: 3.00 },
        { name: 'Vegetable Stock', quantity: '1', unit: 'L', cost: 0.75 },
      ],
      instructions: '1. Toast rice.\n2. Add stock slowly.\n3. Sauté mushrooms separately.\n4. Finish with truffle oil.',
      cost: 8.75
    }
  ]);

  const [view, setView] = useState<'list' | 'edit'>('list');
  const [currentRecipe, setCurrentRecipe] = useState<Recipe>({
    id: '',
    name: '',
    category: '',
    ingredients: '',
    ingredientsList: [],
    instructions: '',
    cost: 0,
    imageUrl: ''
  });
  
  // Search, Filter, Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortOption, setSortOption] = useState<string>('nameAsc');

  // Image Preview State
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // AI State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [optimizationTips, setOptimizationTips] = useState<string | null>(null);
  const [substitutionTips, setSubstitutionTips] = useState<string | null>(null);
  const [costTips, setCostTips] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recipeImageInputRef = useRef<HTMLInputElement>(null);

  const handleEdit = (recipe?: Recipe) => {
    setOptimizationTips(null);
    setSubstitutionTips(null);
    setCostTips(null);
    if (recipe) {
      setCurrentRecipe({
        ...recipe,
        ingredientsList: recipe.ingredientsList || [],
        imageUrl: recipe.imageUrl || ''
      });
    } else {
      setCurrentRecipe({
        id: Date.now().toString(),
        name: '',
        category: '',
        ingredients: '',
        ingredientsList: [{ name: '', quantity: '', unit: '', cost: 0 }],
        instructions: '',
        cost: 0,
        imageUrl: ''
      });
    }
    setView('edit');
  };

  const handleSave = () => {
    if (!currentRecipe.name) return;
    
    // Auto-generate string representation if missing but list exists
    let recipeToSave = { ...currentRecipe };
    if (recipeToSave.ingredientsList && recipeToSave.ingredientsList.length > 0) {
      recipeToSave.ingredients = recipeToSave.ingredientsList
        .map(i => `${i.quantity}${i.unit} ${i.name}`)
        .join('\n');
      
      // Calculate and store total cost
      const totalCost = recipeToSave.ingredientsList.reduce((sum, item) => sum + (item.cost || 0), 0);
      recipeToSave.cost = totalCost;
    }

    setRecipes(prev => {
      const exists = prev.find(r => r.id === currentRecipe.id);
      if (exists) {
        return prev.map(r => r.id === currentRecipe.id ? recipeToSave : r);
      }
      return [...prev, recipeToSave];
    });
    setView('list');
  };

  const handleScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setOptimizationTips(null);
    setSubstitutionTips(null);
    setCostTips(null);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      const prompt = `
        Transcribe this handwritten recipe. 
        Extract the following fields clearly:
        1. Recipe Name
        2. Category (guess if not specified)
        3. Ingredients (list with quantities)
        4. Instructions (step by step)
        
        Format the output exactly like this:
        Name: [Name]
        Category: [Category]
        Ingredients: [Ingredients List]
        Instructions: [Instructions]
      `;
      
      const result = await analyzeImage(base64String, prompt);
      
      // Simple parsing logic (robust parsing would be better in production)
      const nameMatch = result.match(/Name:\s*(.+)/i);
      const catMatch = result.match(/Category:\s*(.+)/i);
      const ingMatch = result.match(/Ingredients:([\s\S]*?)Instructions:/i);
      const instMatch = result.match(/Instructions:([\s\S]*)/i);

      setCurrentRecipe(prev => ({
        ...prev,
        name: nameMatch ? nameMatch[1].trim() : prev.name,
        category: catMatch ? catMatch[1].trim() : prev.category,
        ingredients: ingMatch ? ingMatch[1].trim() : prev.ingredients,
        // AI currently returns a text block, we keep the list as is or clear it for manual entry
        instructions: instMatch ? instMatch[1].trim() : prev.instructions,
      }));
      
      setIsAnalyzing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleRecipeImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentRecipe(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleQuickImageEdit = (recipe: Recipe) => {
      handleEdit(recipe);
      setTimeout(() => {
          recipeImageInputRef.current?.click();
      }, 100);
  };

  const handleOptimize = async () => {
    if (!currentRecipe.name && !currentRecipe.ingredients && (!currentRecipe.ingredientsList || currentRecipe.ingredientsList.length === 0)) {
      alert("Please enter recipe details first.");
      return;
    }
    setIsAnalyzing(true);
    setOptimizationTips(null);
    setCostTips(null);
    setSubstitutionTips(null);
    try {
      const ingredientsStr = currentRecipe.ingredientsList && currentRecipe.ingredientsList.length > 0
        ? currentRecipe.ingredientsList.map(i => `${i.quantity}${i.unit} ${i.name}`).join(', ')
        : currentRecipe.ingredients;

      const recipeText = `
        Name: ${currentRecipe.name}
        Category: ${currentRecipe.category}
        Ingredients: ${ingredientsStr}
        Instructions: ${currentRecipe.instructions}
      `;
      const tips = await getRecipeOptimization(recipeText);
      setOptimizationTips(tips);
    } catch (e) {
      console.error(e);
      alert("Failed to generate tips.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCostAnalysis = async () => {
    if (!currentRecipe.name && !currentRecipe.ingredients && (!currentRecipe.ingredientsList || currentRecipe.ingredientsList.length === 0)) {
      alert("Please enter recipe details first.");
      return;
    }
    setIsAnalyzing(true);
    setCostTips(null);
    setOptimizationTips(null);
    setSubstitutionTips(null);
    try {
      // Prefer the structured list if available to catch latest edits
      const ingredientsStr = currentRecipe.ingredientsList && currentRecipe.ingredientsList.length > 0
        ? currentRecipe.ingredientsList.map(i => `${i.quantity}${i.unit} ${i.name}`).join(', ')
        : currentRecipe.ingredients;

      const recipeText = `
        Name: ${currentRecipe.name}
        Category: ${currentRecipe.category}
        Ingredients: ${ingredientsStr}
        Instructions: ${currentRecipe.instructions}
      `;
      const tips = await analyzeRecipeCost(recipeText);
      setCostTips(tips);
    } catch (e) {
      console.error(e);
      alert("Failed to generate cost analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubstitutions = async () => {
    if (!currentRecipe.name && !currentRecipe.ingredients && (!currentRecipe.ingredientsList || currentRecipe.ingredientsList.length === 0)) {
      alert("Please enter recipe details first.");
      return;
    }
    setIsAnalyzing(true);
    setSubstitutionTips(null);
    setCostTips(null);
    setOptimizationTips(null);
    try {
      const ingredientsStr = currentRecipe.ingredientsList && currentRecipe.ingredientsList.length > 0
        ? currentRecipe.ingredientsList.map(i => `${i.quantity}${i.unit} ${i.name}`).join(', ')
        : currentRecipe.ingredients;

      const recipeText = `
        Name: ${currentRecipe.name}
        Category: ${currentRecipe.category}
        Ingredients: ${ingredientsStr}
      `;
      const tips = await getIngredientSubstitutions(recipeText);
      setSubstitutionTips(tips);
    } catch (e) {
      console.error(e);
      alert("Failed to generate substitutions.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addIngredientRow = () => {
    setCurrentRecipe(prev => ({
      ...prev,
      ingredientsList: [...(prev.ingredientsList || []), { name: '', quantity: '', unit: '', cost: 0 }]
    }));
  };

  const removeIngredientRow = (index: number) => {
    setCurrentRecipe(prev => {
      const newList = prev.ingredientsList?.filter((_, i) => i !== index) || [];
      const newTotalCost = newList.reduce((sum, item) => sum + (item.cost || 0), 0);
      return { ...prev, ingredientsList: newList, cost: newTotalCost };
    });
  };

  const updateIngredientRow = (index: number, field: keyof RecipeIngredient, value: string) => {
    setCurrentRecipe(prev => {
      const newList = [...(prev.ingredientsList || [])];
      
      if (field === 'cost') {
        const numValue = parseFloat(value);
        newList[index] = { ...newList[index], [field]: isNaN(numValue) ? 0 : numValue };
      } else {
        // @ts-ignore
        newList[index] = { ...newList[index], [field]: value };
      }

      // Recalculate Total Cost
      const newTotalCost = newList.reduce((sum, item) => sum + (item.cost || 0), 0);

      return { ...prev, ingredientsList: newList, cost: newTotalCost };
    });
  };

  // Get Unique Categories
  const categories = ['All', ...Array.from(new Set(recipes.map(r => r.category).filter(Boolean)))];

  // Filtering and Sorting Logic
  const displayedRecipes = recipes
    .filter(r => 
      // Search Filter
      (r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
       r.ingredients.toLowerCase().includes(searchQuery.toLowerCase())) &&
      // Category Filter
      (selectedCategory === 'All' || r.category === selectedCategory)
    )
    .sort((a, b) => {
      if (sortOption === 'nameAsc') {
        return a.name.localeCompare(b.name);
      } else if (sortOption === 'costAsc') {
        return (a.cost || 0) - (b.cost || 0);
      } else if (sortOption === 'costDesc') {
        return (b.cost || 0) - (a.cost || 0);
      }
      return 0;
    });

  return (
    <div className="space-y-6">
      {view === 'list' ? (
        <>
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <ChefHat className="w-6 h-6 text-orange-600" /> Recipe Management
            </h2>
            <button 
              onClick={() => handleEdit()}
              className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Recipe
            </button>
          </div>

          {/* Search, Filter & Sort Controls */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
              <input 
                type="text" 
                placeholder="Search recipes by name or ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            
            <div className="flex gap-2">
              {/* Category Filter */}
              <div className="relative">
                <Filter className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                <select 
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="pl-9 pr-8 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none text-sm text-gray-700 min-w-[140px]"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Sort Options */}
              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                <select 
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="pl-9 pr-8 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 appearance-none text-sm text-gray-700 min-w-[140px]"
                >
                  <option value="nameAsc">Name (A-Z)</option>
                  <option value="costAsc">Cost (Low-High)</option>
                  <option value="costDesc">Cost (High-Low)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedRecipes.length === 0 ? (
                <div className="col-span-full text-center py-10 text-gray-400">
                    <p>No recipes found matching your filters.</p>
                </div>
            ) : (
                displayedRecipes.map(recipe => (
                <div key={recipe.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition group">
                    {recipe.imageUrl && (
                        <div className="h-48 w-full overflow-hidden border-b border-gray-100 relative">
                            <img src={recipe.imageUrl} alt={recipe.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            {/* Overlay Controls */}
                            <div className="absolute inset-0 bg-stone-900/40 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button 
                                    onClick={() => setPreviewImageUrl(recipe.imageUrl || null)}
                                    className="bg-white text-gray-800 p-2 rounded-full hover:bg-gray-100 shadow-lg"
                                    title="View Original Image"
                                >
                                    <Eye className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => handleQuickImageEdit(recipe)}
                                    className="bg-orange-600 text-white p-2 rounded-full hover:bg-orange-700 shadow-lg"
                                    title="Edit Photo"
                                >
                                    <Camera className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    )}
                    <div className="p-6">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-full">
                        {recipe.category || 'Uncategorized'}
                        </span>
                        <div className="flex gap-2">
                        <button 
                            onClick={() => alert(`Printing ${recipe.name}...`)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <Printer className="w-4 h-4" />
                        </button>
                        </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{recipe.name}</h3>
                    <div className="flex justify-between items-end mb-4">
                        <p className="text-gray-500 text-sm line-clamp-2 flex-1 whitespace-pre-line pr-2">
                        {recipe.ingredients}
                        </p>
                        <span className="text-sm font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded">
                        ${recipe.cost?.toFixed(2) || '0.00'}
                        </span>
                    </div>
                    <button 
                        onClick={() => handleEdit(recipe)}
                        className="w-full py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 flex items-center justify-center gap-2"
                    >
                        <Edit2 className="w-4 h-4" /> View & Edit Details
                    </button>
                    </div>
                </div>
                ))
            )}
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
            <button 
              onClick={() => setView('list')}
              className="text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" /> Back to List
            </button>
            <h2 className="text-xl font-bold text-gray-800">
              {currentRecipe.id ? 'Edit Recipe' : 'New Recipe'}
            </h2>
            <div className="flex gap-2">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100"
                disabled={isAnalyzing}
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                Scan Handwriting
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleScan} 
              />
              <button 
                onClick={handleOptimize}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100"
              >
                 {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                 AI Optimize
              </button>
              <button 
                onClick={handleCostAnalysis}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-3 py-1.5 bg-yellow-50 text-yellow-700 rounded-lg text-sm font-medium hover:bg-yellow-100"
              >
                 {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
                 Cost & Waste AI
              </button>
              <button 
                onClick={handleSubstitutions}
                disabled={isAnalyzing}
                className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-medium hover:bg-green-100"
              >
                 {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Repeat className="w-4 h-4" />}
                 Substitutions
              </button>
              <button 
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-1.5 bg-stone-700 text-white rounded-lg text-sm font-medium hover:bg-stone-800"
              >
                <Save className="w-4 h-4" /> Save
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Recipe Name</label>
                <input 
                  type="text" 
                  value={currentRecipe.name}
                  onChange={(e) => setCurrentRecipe({...currentRecipe, name: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="e.g. Grandma's Lasagna"
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                <input 
                  type="text" 
                  value={currentRecipe.category}
                  onChange={(e) => setCurrentRecipe({...currentRecipe, category: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="e.g. Pasta, Dessert"
                />
              </div>

              {/* Recipe Image Upload */}
              <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Recipe Photo</label>
                  <div className="flex items-start gap-4">
                      {currentRecipe.imageUrl ? (
                          <div className="relative group">
                            <img 
                                src={currentRecipe.imageUrl} 
                                alt="Recipe" 
                                className="w-24 h-24 object-cover rounded-lg border border-gray-200 cursor-pointer" 
                                onClick={() => setPreviewImageUrl(currentRecipe.imageUrl || null)}
                            />
                            <div className="absolute inset-0 bg-stone-900/30 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <Eye className="w-6 h-6 text-white" />
                            </div>
                            <button 
                              onClick={() => setCurrentRecipe({...currentRecipe, imageUrl: ''})}
                              className="absolute -top-2 -right-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200 z-10"
                            >
                                <X className="w-3 h-3" />
                            </button>
                          </div>
                      ) : (
                          <div className="w-24 h-24 bg-gray-50 rounded-lg border border-dashed border-gray-300 flex items-center justify-center text-gray-400">
                              <ImageIcon className="w-8 h-8 opacity-50" />
                          </div>
                      )}
                      <div>
                        <button
                            onClick={() => recipeImageInputRef.current?.click()}
                            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                        >
                            <ImageIcon className="w-4 h-4" />
                            {currentRecipe.imageUrl ? 'Change Photo' : 'Upload Photo'}
                        </button>
                        <p className="text-xs text-gray-400 mt-2">Recommended: 800x600px, JPG or PNG.</p>
                        <input
                            type="file"
                            ref={recipeImageInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleRecipeImageUpload}
                        />
                      </div>
                  </div>
              </div>

              <div className="bg-orange-50/50 p-5 rounded-xl border border-orange-100">
                <div className="flex justify-between items-end mb-3">
                    <label className="block text-sm font-bold text-gray-800">Ingredients & Costing</label>
                    <div className="text-right">
                        <span className="text-xs text-gray-500 block">Total Recipe Cost</span>
                        <span className="text-2xl font-bold text-green-600">${currentRecipe.cost?.toFixed(2) || '0.00'}</span>
                    </div>
                </div>
                
                <div className="space-y-2 bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                  <div className="flex gap-2 text-xs font-bold text-gray-400 mb-1 px-1 uppercase tracking-wider">
                     <span className="w-16">Qty</span>
                     <span className="w-16">Unit</span>
                     <span className="flex-1">Ingredient Item</span>
                     <span className="w-20 text-right">Cost ($)</span>
                     <span className="w-6"></span>
                  </div>
                  {currentRecipe.ingredientsList?.map((ing, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input 
                        type="text" 
                        value={ing.quantity}
                        onChange={(e) => updateIngredientRow(idx, 'quantity', e.target.value)}
                        placeholder="Qty" 
                        className="w-16 border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-orange-500 outline-none"
                      />
                      <input 
                        type="text" 
                        value={ing.unit}
                        onChange={(e) => updateIngredientRow(idx, 'unit', e.target.value)}
                        placeholder="Unit" 
                        className="w-16 border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-orange-500 outline-none"
                      />
                      <input 
                        type="text" 
                        value={ing.name}
                        onChange={(e) => updateIngredientRow(idx, 'name', e.target.value)}
                        placeholder="Item Name" 
                        className="flex-1 border border-gray-200 rounded-md p-2 text-sm focus:ring-1 focus:ring-orange-500 outline-none"
                      />
                      <div className="relative w-20">
                          <span className="absolute left-2 top-2 text-gray-400 text-xs">$</span>
                          <input 
                            type="number" 
                            value={ing.cost || ''}
                            onChange={(e) => updateIngredientRow(idx, 'cost', e.target.value)}
                            placeholder="0.00" 
                            className="w-full border border-gray-200 rounded-md py-2 pl-5 pr-2 text-sm text-right font-medium focus:ring-1 focus:ring-green-500 outline-none"
                          />
                      </div>
                      <button 
                        type="button"
                        onClick={() => removeIngredientRow(idx)}
                        className="text-gray-400 hover:text-red-500 p-1 transition-colors"
                        title="Remove Ingredient"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  <div className="pt-2">
                    <button 
                        type="button"
                        onClick={addIngredientRow}
                        className="flex items-center gap-1 text-xs text-orange-600 font-bold hover:bg-orange-50 px-3 py-1.5 rounded transition-colors"
                    >
                        <Plus className="w-3 h-3" /> Add Item
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Preparation Instructions</label>
                <textarea 
                  value={currentRecipe.instructions}
                  onChange={(e) => setCurrentRecipe({...currentRecipe, instructions: e.target.value})}
                  rows={12}
                  className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="1. Preheat oven to 180°C...&#10;2. Mix ingredients..."
                />
              </div>

              {/* AI Optimization Tips Display */}
              {optimizationTips && (
                <div className="bg-purple-50 p-4 rounded-xl border border-purple-200 animate-in fade-in slide-in-from-bottom-2 relative">
                  <button 
                    onClick={() => setOptimizationTips(null)}
                    className="absolute top-2 right-2 text-purple-400 hover:text-purple-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <h4 className="font-bold text-purple-900 flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-purple-600" /> Chef's Optimization Tips
                  </h4>
                  <div className="text-sm text-purple-800 whitespace-pre-line leading-relaxed">
                    {optimizationTips}
                  </div>
                </div>
              )}
              
              {/* AI Cost Analysis Tips Display */}
              {costTips && (
                <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200 animate-in fade-in slide-in-from-bottom-2 relative">
                  <button 
                    onClick={() => setCostTips(null)}
                    className="absolute top-2 right-2 text-yellow-500 hover:text-yellow-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <h4 className="font-bold text-yellow-900 flex items-center gap-2 mb-2">
                    <DollarSign className="w-4 h-4 text-yellow-600" /> Cost & Waste Analysis
                  </h4>
                  <div className="text-sm text-yellow-900 whitespace-pre-line leading-relaxed">
                    {costTips}
                  </div>
                </div>
              )}

              {/* AI Substitutions Tips Display */}
              {substitutionTips && (
                <div className="bg-green-50 p-4 rounded-xl border border-green-200 animate-in fade-in slide-in-from-bottom-2 relative">
                  <button 
                    onClick={() => setSubstitutionTips(null)}
                    className="absolute top-2 right-2 text-green-400 hover:text-green-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <h4 className="font-bold text-green-900 flex items-center gap-2 mb-2">
                    <Repeat className="w-4 h-4 text-green-600" /> Ingredient Substitutions
                  </h4>
                  <div className="text-sm text-green-800 whitespace-pre-line leading-relaxed">
                    {substitutionTips}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- IMAGE PREVIEW MODAL --- */}
      {previewImageUrl && (
          <div className="fixed inset-0 bg-stone-900/90 z-50 flex items-center justify-center p-4" onClick={() => setPreviewImageUrl(null)}>
              <button 
                onClick={() => setPreviewImageUrl(null)} 
                className="absolute top-4 right-4 text-white hover:text-gray-300 z-50"
              >
                  <X className="w-8 h-8" />
              </button>
              <div className="max-w-4xl max-h-[90vh] relative" onClick={(e) => e.stopPropagation()}>
                  <img src={previewImageUrl} alt="Original Full Size" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl" />
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
                      <button 
                        className="bg-stone-900/70 text-white px-4 py-2 rounded-full flex items-center gap-2 hover:bg-stone-950"
                        onClick={() => window.open(previewImageUrl, '_blank')}
                      >
                          <Maximize2 className="w-4 h-4" /> Open Full
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
