const TOKEN_KEY = 'mt_token';
const USER_KEY = 'mt_user';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
}

export interface ServerProfile {
  heightCm: number;
  weightKg: number;
  age: number;
  gender: string;
  activityLevel: string;
  goal: string;
  targetCalories: number;
  customCalories?: number | null;
  customProtein?: number | null;
  customCarbs?: number | null;
  customFat?: number | null;
  customWaterMl?: number | null;
  /** Local YYYY-MM-DD used for the weight log entry (request only) */
  date?: string;
}

export interface ServerMealItem {
  id: string;
  mealType: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
}

export interface ServerLog {
  id: string | null;
  date: string;
  waterMl: number;
  meals: ServerMealItem[];
}

export interface ProgressDay {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
}

export interface ProgressData {
  daily: ProgressDay[];
  weights: { date: string; weightKg: number }[];
  streak: number;
}

export interface RecipeIngredient {
  name: string;
  servingSize: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface CustomFoodRecord {
  id: string;
  name: string;
  servingLabel: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
}

export type CustomFoodInput = Omit<CustomFoodRecord, 'id' | 'createdAt'>;

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  ingredientsJson: RecipeIngredient[];
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
}

export interface AiParsedItem {
  foodName: string;
  mealType: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  quantity: number;
  isLiquid: boolean;
  amount: number;
  size: 'small' | 'medium' | 'large';
}

export interface MealSuggestion {
  meals: { name: string; description: string; calories: number; protein: number; costBdt: number; ingredients: string[] }[];
  bazarChecklist: { item: string; quantity: string; costBdt: number }[];
  note: string;
}

export interface MacroMealSuggestion {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealType: string;
}

export interface WeeklyCoach {
  summary: string;
  tips: { title: string; insight: string; action: string }[];
  loggedDays: number;
}

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getStoredUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return getToken() && raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export const saveSession = (token: string, user: AuthUser) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Fired when the server rejects the stored token, so the app can log out. */
export const UNAUTHORIZED_EVENT = 'mt:unauthorized';

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Network error. Please check your connection.');
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`;
    if (res.status === 401 && token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

const localToday = (): string => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const api = {
  signup: (name: string, email: string, password: string, otp: string, confirmPassword: string) =>
    request<{ token: string; user: AuthUser }>('/api/auth?action=signup', 'POST', { name, email, password, confirmPassword, otp }),
  sendSignupOtp: (email: string) => request<{ success: boolean }>('/api/auth?action=send-otp', 'POST', { email }),
  forgotPassword: (email: string) => request<{ success: boolean }>('/api/auth?action=forgot-password', 'POST', { email }),
  resetPassword: (email: string, otp: string, newPassword: string, confirmPassword: string) =>
    request<{ success: boolean }>('/api/auth?action=reset-password', 'POST', { email, otp, newPassword, confirmPassword }),
  changePasswordCode: (email: string) => request<{ success: boolean }>('/api/auth?action=change-password', 'POST', { action: 'send-code', email }),
  changePassword: (payload: { email: string; otp: string; currentPassword: string; newPassword: string; confirmPassword: string }) =>
    request<{ success: boolean }>('/api/auth?action=change-password', 'POST', payload),
  login: (email: string, password: string) =>
    request<{ token: string; user: AuthUser }>('/api/auth?action=login', 'POST', { email, password }),

  getProfile: () =>
    request<{ profile: ServerProfile | null; user?: Pick<AuthUser, 'avatarUrl' | 'coverUrl'> | null }>(
      `/api/profile?today=${encodeURIComponent(localToday())}`,
    ),
  saveProfile: (profile: ServerProfile) => request<{ profile: ServerProfile }>('/api/profile', 'PUT', profile),
  saveProfilePhotos: (photos: { avatarUrl?: string | null; coverUrl?: string | null }) =>
    request<{ user: Pick<AuthUser, 'avatarUrl' | 'coverUrl'> }>('/api/profile', 'PUT', photos),

  getLog: (date: string) => request<{ log: ServerLog }>(`/api/logs?date=${encodeURIComponent(date)}`),
  addMeal: (date: string, meal: Omit<ServerMealItem, 'id'>) =>
    request<{ log: ServerLog }>('/api/logs', 'POST', { date, meal }),
  addMeals: (date: string, meals: Omit<ServerMealItem, 'id'>[]) =>
    request<{ log: ServerLog; addedIds: string[] }>('/api/logs', 'POST', { date, meals }),
  setWater: (date: string, waterMl: number) => request<{ log: ServerLog }>('/api/logs', 'POST', { date, waterMl }),
  setMealQuantity: (id: string, quantity: number) =>
    request<{ success: boolean }>(`/api/logs?id=${encodeURIComponent(id)}`, 'PUT', { quantity }),
  deleteMeal: (id: string) => request<{ success: boolean }>(`/api/logs?id=${encodeURIComponent(id)}`, 'DELETE'),

  parseMeal: (payload: { text?: string; imageBase64?: string; mimeType?: string }) =>
    request<{ items: AiParsedItem[] }>('/api/ai?action=parse-meal', 'POST', payload),

  suggestMeal: (payload: { remainingCalories: number; remainingProtein: number; budgetBdt: number }) =>
    request<MealSuggestion>('/api/ai?action=suggest-meal', 'POST', payload),
  suggestMealByMacros: (payload: { mode: 'remaining-macros'; date: string; remainingCalories: number; remainingProtein: number; remainingCarbs: number; remainingFat: number }) =>
    request<{ meals: MacroMealSuggestion[] }>('/api/ai?action=suggest-meal', 'POST', payload),
  weeklyCoach: (today: string) => request<WeeklyCoach>(`/api/ai?action=weekly-coach&today=${encodeURIComponent(today)}`),

  getProgress: () => request<ProgressData>(`/api/progress?today=${encodeURIComponent(localToday())}`),
  getStreak: () => request<{ streak: number }>(`/api/progress?streakOnly=1&today=${encodeURIComponent(localToday())}`),

  getRecipes: () => request<{ recipes: Recipe[] }>('/api/recipes'),
  saveRecipe: (r: { name: string; servings: number; ingredients: RecipeIngredient[] }) =>
    request<{ recipe: Recipe }>('/api/recipes', 'POST', r),
  deleteRecipe: (id: string) => request<{ success: boolean }>(`/api/recipes?id=${encodeURIComponent(id)}`, 'DELETE'),
  getCustomFoods: () => request<{ foods: CustomFoodRecord[] }>('/api/profile?resource=custom-food', 'GET'),
  createCustomFood: (food: CustomFoodInput) => request<{ food: CustomFoodRecord }>('/api/profile?resource=custom-food', 'POST', food),
  deleteCustomFood: (id: string) => request<{ success: boolean }>(`/api/profile?resource=custom-food&id=${encodeURIComponent(id)}`, 'DELETE'),
  resetAllLogs: () => request<{ success: boolean }>('/api/account?action=reset-logs', 'POST', {}),
  deleteAccount: (currentPassword: string) => request<{ success: boolean }>('/api/account?action=delete-account', 'POST', { currentPassword }),
};
