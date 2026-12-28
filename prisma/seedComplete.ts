import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'
import { config } from 'dotenv'
import pg from 'pg'
import { PrismaClient } from '../generated/prisma/client'

config()

const connectionString = process.env.DATABASE_URL
const pool = new pg.Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
})
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

/**
 * Complete Seed File for Ghorer Khabar
 * 
 * Creates:
 * - 5 Kitchens with unique sellers/chefs
 * - 10+ dishes per kitchen (50+ total dishes)
 * - Subscription plans for each kitchen
 * - 25 customers (buyers)
 * - Multiple orders (some completed)
 * - Reviews on completed orders
 */

// Real coordinates for Dhaka zones (with slight jitter for individual addresses)
const DHAKA_ZONE_COORDS: Record<string, { latitude: number; longitude: number }> = {
  Dhanmondi: { latitude: 23.7461, longitude: 90.3742 },
  Gulshan: { latitude: 23.7925, longitude: 90.4078 },
  Banani: { latitude: 23.7937, longitude: 90.4066 },
  Uttara: { latitude: 23.8759, longitude: 90.3795 },
  Mohammadpur: { latitude: 23.7662, longitude: 90.3589 },
}

const generateDhakaCoordinates = (zone?: string) => {
  const base = (zone && DHAKA_ZONE_COORDS[zone]) || { latitude: 23.8103, longitude: 90.4125 }
  const variation = 0.015 // ~1.5km radius within the zone

  return {
    latitude: base.latitude + (Math.random() - 0.5) * variation,
    longitude: base.longitude + (Math.random() - 0.5) * variation,
  }
}

// Helper function to generate a random rating
const randomRating = (min = 3.5, max = 5.0) => {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10
}

// Helper function to pick random items from array
const pickRandom = <T,>(arr: T[], count: number): T[] => {
  const shuffled = [...arr].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, Math.min(count, arr.length))
}

// Helper function to generate prices ending in .00 or .99
const generatePrice = (min: number, max: number): number => {
  const basePrice = Math.floor(Math.random() * (max - min) + min)
  const endsWith99 = Math.random() > 0.5
  return endsWith99 ? basePrice + 0.99 : basePrice + 0.00
}

// Helper function to round prices to end in .00 or .99
const roundPriceToEndDigits = (price: number): number => {
  const base = Math.floor(price)
  const decimal = price - base
  return decimal < 0.5 ? base + 0.00 : base + 0.99
}

// Helper function to create proper weekly schedule for subscription plans
const createWeeklySchedule = (dishes: any[], mealsPerDay: number): Record<string, any> => {
  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']
  const mealTypes = ['breakfast', 'lunch', 'snacks', 'dinner']
  const mealTimes: Record<string, string> = {
    breakfast: '08:30',
    lunch: '13:00',
    snacks: '16:00',
    dinner: '20:00',
  }
  
  const schedule: Record<string, any> = {}
  
  for (const day of days) {
    schedule[day] = {}
    const selectedMeals = pickRandom(mealTypes, mealsPerDay)
    
    for (const meal of selectedMeals) {
      schedule[day][meal] = {
        time: mealTimes[meal],
        dishIds: pickRandom(dishes, 2).map((d: any) => d.id),
      }
    }
  }
  
  return schedule
}

// Curated food-matched images (Unsplash + Pexels, all domains whitelisted in next.config.ts)
const kitchenCoverImages = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1400&auto=format&fit=crop',
]

const dishImageBank: Record<string, string[]> = {
  'Hyderabadi Chicken Biryani': [
    'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=1200&auto=format&fit=crop',
  ],
  'Beef Bhuna Khichuri': [
    'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=1200&auto=format&fit=crop',
  ],
  'Mutton Kacchi Biryani': [
    'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?q=80&w=1200&auto=format&fit=crop',
  ],
  'Chicken Korma': [
    'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?q=80&w=1200&auto=format&fit=crop',
  ],
  'Shorshe Ilish': [
    'https://images.unsplash.com/photo-1695287518465-27a36cb76742?q=80&w=1200&auto=format&fit=crop',
  ],
  'Vegetable Khichuri': [
    'https://images.unsplash.com/photo-1596797038530-2c107229654b?q=80&w=1200&auto=format&fit=crop',
  ],
  'Rui Macher Kalia': [
    'https://images.unsplash.com/photo-1598514982205-f36b96d1e8d4?q=80&w=1200&auto=format&fit=crop',
  ],
  'Chingri Malai Curry': [
    'https://images.unsplash.com/photo-1565557623262-b51c2513a641?q=80&w=1200&auto=format&fit=crop',
  ],
  'Chicken Rezala': [
    'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?q=80&w=1200&auto=format&fit=crop',
  ],
  'Paneer Butter Masala': [
    'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=1200&auto=format&fit=crop',
  ],
  'Aloo Paratha with Curd': [
    'https://images.unsplash.com/photo-1626074353765-517a681e40be?q=80&w=1200&auto=format&fit=crop',
  ],
  'Egg Bhurji with Ruti': [
    'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=1200&auto=format&fit=crop',
  ],
  'Puri with Aloo Bhaji': [
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=1200&auto=format&fit=crop',
  ],
  'Dal Tadka': [
    'https://images.unsplash.com/photo-1511914678378-2906b1f69dcf?q=80&w=1200&auto=format&fit=crop',
  ],
  'Mixed Vegetable Bhaji': [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1200&auto=format&fit=crop',
  ],
  'Begun Bhaji': [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1200&auto=format&fit=crop',
  ],
  'Raita': [
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=1200&auto=format&fit=crop',
  ],
  'Payesh': [
    'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?q=80&w=1200&auto=format&fit=crop',
  ],
  'Mishti Doi': [
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=1200&auto=format&fit=crop',
  ],
  'Rosogolla': [
    'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?q=80&w=1200&auto=format&fit=crop',
  ],
  'Gulab Jamun': [
    'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?q=80&w=1200&auto=format&fit=crop',
  ],
}

const dishImageFallbacks = [
  'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1200&auto=format&fit=crop',
]

const planCoverImages = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1562059390-a761a084768e?q=80&w=1400&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1400&auto=format&fit=crop',
]

const getKitchenCoverImage = (index: number) => kitchenCoverImages[index % kitchenCoverImages.length]
const getDishImage = (name: string) => {
  const bank = dishImageBank[name]
  if (bank && bank.length) return bank[Math.floor(Math.random() * bank.length)]
  return dishImageFallbacks[Math.floor(Math.random() * dishImageFallbacks.length)]
}
const getPlanCoverImage = () => planCoverImages[Math.floor(Math.random() * planCoverImages.length)]

async function main() {
  console.log('🌱 Starting complete seed process...\n')

  // ==================== STEP 0: Cleanup Existing Data ====================
  console.log('🧹 Cleaning up existing seed data...')
  
  // Delete in correct order (respecting foreign key constraints)
  await prisma.review.deleteMany({})
  await prisma.favorite.deleteMany({})
  await prisma.user_subscriptions.deleteMany({})
  await prisma.orderItem.deleteMany({})
  await prisma.order.deleteMany({})
  await prisma.subscription_plans.deleteMany({})
  await prisma.inventory_items.deleteMany({})
  await prisma.ingredients.deleteMany({})
  await prisma.menu_item_images.deleteMany({})
  await prisma.menu_items.deleteMany({})
  await prisma.kitchenGallery.deleteMany({})
  await prisma.kitchen.deleteMany({})
  await prisma.address.deleteMany({})
  await prisma.user.deleteMany({})
  
  console.log('✅ Cleanup completed\n')

  // Hash the common password for all users (testing purposes)
  const commonPassword = 'asdfasdf'
  const hashedPassword = await bcrypt.hash(commonPassword, 10)
  console.log(`🔐 Using password: "${commonPassword}" (hashed with bcrypt)\n`)
  // ==================== STEP 0.5: Create Admin User ====================
  console.log('👤 Creating admin user...')
  const admin = await prisma.user.create({
    data: {
      id: `admin_${Math.random().toString(36).substring(7)}`,
      name: 'Admin',
      email: 'admin@ghorerkhabar.com',
      password: hashedPassword,
      role: 'ADMIN',
      emailVerified: true,
      avatar: 'https://ui-avatars.com/api/?name=Admin&background=FF6B6B',
    },
  })
  console.log(`✅ Admin created: ${admin.email}\n`)


  // ==================== STEP 1: Create 5 Sellers/Chefs ====================
  console.log('👨‍🍳 Creating 5 sellers/chefs...')
  
  const sellersData = [
    {
      name: 'Fatima Rahman',
      email: 'fatima.rahman@ghorerkhabar.com',
      kitchenName: "Fatima's Home Kitchen",
      kitchenType: 'Home Kitchen',
      kitchenDescription: 'Authentic Bengali home-style cooking with a modern twist. Specializing in traditional recipes passed down through generations.',
      area: 'Dhanmondi',
    },
    {
      name: 'Kamal Hossain',
      email: 'kamal.hossain@ghorerkhabar.com',
      kitchenName: "Kamal's Biryani House",
      kitchenType: 'Specialty Kitchen',
      kitchenDescription: 'Master of Biryani and Kacchi. Over 15 years of experience in creating the perfect dum biryani.',
      area: 'Gulshan',
    },
    {
      name: 'Shabnam Akter',
      email: 'shabnam.akter@ghorerkhabar.com',
      kitchenName: "Shabnam's Healthy Meals",
      kitchenType: 'Health Kitchen',
      kitchenDescription: 'Focus on nutritious, balanced meals. Perfect for health-conscious individuals and families.',
      area: 'Banani',
    },
    {
      name: 'Rahim Ahmed',
      email: 'rahim.ahmed@ghorerkhabar.com',
      kitchenName: "Rahim's Fusion Kitchen",
      kitchenType: 'Fusion Kitchen',
      kitchenDescription: 'Blending traditional Bengali flavors with international cuisine. Unique and innovative dishes.',
      area: 'Uttara',
    },
    {
      name: 'Nasrin Begum',
      email: 'nasrin.begum@ghorerkhabar.com',
      kitchenName: "Nasrin's Vegetarian Delights",
      kitchenType: 'Vegetarian Kitchen',
      kitchenDescription: 'Exclusively vegetarian Bengali cuisine. Proving that vegetarian food can be incredibly delicious.',
      area: 'Mohammadpur',
    },
  ]

  const sellers: any[] = []
  const kitchens: any[] = []

  for (const [sellerIndex, sellerData] of sellersData.entries()) {
    const coords = generateDhakaCoordinates(sellerData.area)
    
    // Create seller user
    const seller = await prisma.user.create({
      data: {
        id: `seller_${Math.random().toString(36).substring(7)}`,
        name: sellerData.name,
        email: sellerData.email,
        password: hashedPassword,
        role: 'SELLER',
        emailVerified: true,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(sellerData.name)}&background=random`,
      },
    })
    sellers.push(seller)

    // Create address for kitchen
    const address = await prisma.address.create({
      data: {
        userId: seller.id,
        label: 'Kitchen Address',
        address: `${sellerData.area}, Dhaka`,
        zone: sellerData.area,
        latitude: coords.latitude,
        longitude: coords.longitude,
        isDefault: true,
        isKitchenAddress: true,
      },
    })

    // Create kitchen
    const kitchen = await prisma.kitchen.create({
      data: {
        sellerId: seller.id,
        name: sellerData.kitchenName,
        type: sellerData.kitchenType,
        description: sellerData.kitchenDescription,
        location: `${sellerData.area}, Dhaka`,
        area: sellerData.area,
        addressId: address.id,
        latitude: coords.latitude,
        longitude: coords.longitude,
        onboardingCompleted: true,
        isVerified: true,
        isActive: true,
        isOpen: true,
        kriScore: Math.floor(Math.random() * 30) + 70, // 70-100
        rating: randomRating(4.0, 5.0),
        reviewCount: Math.floor(Math.random() * 50) + 10,
        totalOrders: Math.floor(Math.random() * 200) + 50,
        totalRevenue: Math.floor(Math.random() * 100000) + 50000,
        satisfactionRate: randomRating(0.85, 0.98), // 85%-98% as decimal
        responseTime: Math.floor(Math.random() * 30) + 5, // 5-35 minutes
        deliveryRate: randomRating(0.90, 0.99), // 90%-99% as decimal
        coverImage: getKitchenCoverImage(sellerIndex),
        profileImage: `https://ui-avatars.com/api/?name=${encodeURIComponent(sellerData.kitchenName)}&background=random`,
        max_capacity: 15,
        breakfast_capacity: 10,
        lunch_capacity: 20,
        snacks_capacity: 12,
        dinner_capacity: 20,
        operatingDays: {
          SATURDAY: true,
          SUNDAY: true,
          MONDAY: true,
          TUESDAY: true,
          WEDNESDAY: true,
          THURSDAY: true,
          FRIDAY: true,
        },
      },
    })
    kitchens.push(kitchen)

    console.log(`✅ Created seller: ${seller.name} with kitchen: ${kitchen.name}`)
  }

  // ==================== STEP 2: Create Dishes (10+ per kitchen) ====================
  console.log('\n🍽️  Creating dishes for each kitchen...')

  const dishTemplates = [
    // Main Courses
    {
      name: 'Hyderabadi Chicken Biryani',
      category: 'MAIN_COURSE',
      description: 'Authentic Hyderabadi Dum Biryani cooked with aged basmati rice, tender marinated chicken, and aromatic saffron spices.',
      tags: ['Rice', 'Chicken', 'Spicy', 'Biryani'],
      price: 350, prepTime: 45, calories: 800, spiciness: 'Medium', isVegetarian: false,
      ingredients: [
        { name: 'Basmati Rice', quantity: 0.25, unit: 'kg', cost: 45 },
        { name: 'Chicken', quantity: 0.3, unit: 'kg', cost: 90 },
        { name: 'Yogurt', quantity: 0.1, unit: 'liters', cost: 20 },
        { name: 'Ghee', quantity: 0.03, unit: 'kg', cost: 35 },
      ],
    },
    {
      name: 'Beef Bhuna Khichuri',
      category: 'MAIN_COURSE',
      description: 'Traditional Bengali Beef Khichuri slow-cooked with chinigura rice, roasted moong dal, and tender spiced beef.',
      tags: ['Rice', 'Beef', 'Spicy', 'Traditional'],
      price: 420, prepTime: 50, calories: 950, spiciness: 'High', isVegetarian: false,
      ingredients: [
        { name: 'Chinigura Rice', quantity: 0.25, unit: 'kg', cost: 40 },
        { name: 'Moong Dal', quantity: 0.15, unit: 'kg', cost: 25 },
        { name: 'Beef', quantity: 0.25, unit: 'kg', cost: 185 },
      ],
    },
    {
      name: 'Mutton Kacchi Biryani',
      category: 'MAIN_COURSE',
      description: 'Classic Dhaka-style Kacchi Biryani with marinated mutton, potatoes, and fragrant basmati rice steamed on dum.',
      tags: ['Rice', 'Mutton', 'Biryani', 'Premium'],
      price: 550, prepTime: 120, calories: 1200, spiciness: 'Medium', isVegetarian: false,
      ingredients: [
        { name: 'Mutton', quantity: 0.3, unit: 'kg', cost: 270 },
        { name: 'Basmati Rice', quantity: 0.25, unit: 'kg', cost: 45 },
        { name: 'Potatoes', quantity: 0.1, unit: 'kg', cost: 8 },
        { name: 'Ghee', quantity: 0.04, unit: 'kg', cost: 45 },
      ],
    },
    {
      name: 'Chicken Korma',
      category: 'MAIN_COURSE',
      description: 'Mild and creamy Bengali chicken korma simmered with yogurt, fried onions, and aromatic whole spices.',
      tags: ['Chicken', 'Curry', 'Mild', 'Creamy'],
      price: 280, prepTime: 40, calories: 550, spiciness: 'Mild', isVegetarian: false,
      ingredients: [
        { name: 'Chicken', quantity: 0.3, unit: 'kg', cost: 90 },
        { name: 'Yogurt', quantity: 0.1, unit: 'liters', cost: 20 },
        { name: 'Onions', quantity: 0.1, unit: 'kg', cost: 10 },
      ],
    },
    {
      name: 'Shorshe Ilish',
      category: 'MAIN_COURSE',
      description: 'Fresh Padma Hilsa fish simmered in a pungent mustard-turmeric gravy with green chilies.',
      tags: ['Fish', 'Ilish', 'Mustard', 'Traditional'],
      price: 650, prepTime: 40, calories: 600, spiciness: 'High', isVegetarian: false,
      ingredients: [
        { name: 'Hilsa Fish', quantity: 2, unit: 'pcs', cost: 420 },
        { name: 'Mustard Oil', quantity: 0.05, unit: 'liters', cost: 20 },
        { name: 'Mustard Seeds', quantity: 0.03, unit: 'kg', cost: 15 },
      ],
    },
    {
      name: 'Vegetable Khichuri',
      category: 'MAIN_COURSE',
      description: 'Comforting homestyle rice and lentil khichuri cooked with seasonal vegetables and mild spices.',
      tags: ['Rice', 'Vegetarian', 'Healthy', 'Comfort'],
      price: 180, prepTime: 35, calories: 400, spiciness: 'Medium', isVegetarian: true,
      ingredients: [
        { name: 'Chinigura Rice', quantity: 0.2, unit: 'kg', cost: 32 },
        { name: 'Moong Dal', quantity: 0.1, unit: 'kg', cost: 16 },
        { name: 'Mixed Vegetables', quantity: 0.2, unit: 'kg', cost: 25 },
      ],
    },
    {
      name: 'Rui Macher Kalia',
      category: 'MAIN_COURSE',
      description: 'Traditional Bengali Rui fish curry cooked in rich onion-tomato gravy with garam masala.',
      tags: ['Fish', 'Rui', 'Curry', 'Homestyle'],
      price: 280, prepTime: 35, calories: 480, spiciness: 'Medium', isVegetarian: false,
      ingredients: [
        { name: 'Rui Fish', quantity: 2, unit: 'pcs', cost: 140 },
        { name: 'Onions', quantity: 0.1, unit: 'kg', cost: 10 },
        { name: 'Tomatoes', quantity: 0.1, unit: 'kg', cost: 12 },
      ],
    },
    {
      name: 'Chingri Malai Curry',
      category: 'MAIN_COURSE',
      description: 'Jumbo prawns gently poached in velvety coconut milk curry with aromatic Bengali spices.',
      tags: ['Prawn', 'Coconut', 'Mild', 'Premium'],
      price: 480, prepTime: 30, calories: 520, spiciness: 'Mild', isVegetarian: false,
      ingredients: [
        { name: 'Tiger Prawns', quantity: 0.25, unit: 'kg', cost: 260 },
        { name: 'Coconut Milk', quantity: 0.2, unit: 'liters', cost: 45 },
        { name: 'Ghee', quantity: 0.02, unit: 'kg', cost: 24 },
      ],
    },
    {
      name: 'Chicken Rezala',
      category: 'MAIN_COURSE',
      description: 'Royal white-gravy chicken curry flavored with kewra water, cashews, and black pepper.',
      tags: ['Chicken', 'Curry', 'Yogurt', 'Festive'],
      price: 320, prepTime: 45, calories: 620, spiciness: 'Medium', isVegetarian: false,
      ingredients: [
        { name: 'Chicken', quantity: 0.3, unit: 'kg', cost: 90 },
        { name: 'Yogurt', quantity: 0.1, unit: 'liters', cost: 20 },
        { name: 'Cashews', quantity: 0.02, unit: 'kg', cost: 30 },
      ],
    },
    {
      name: 'Paneer Butter Masala',
      category: 'MAIN_COURSE',
      description: 'Soft cottage cheese cubes simmered in rich, buttery tomato and cashew gravy.',
      tags: ['Vegetarian', 'Paneer', 'Creamy', 'Mild'],
      price: 240, prepTime: 30, calories: 450, spiciness: 'Mild', isVegetarian: true,
      ingredients: [
        { name: 'Paneer', quantity: 0.2, unit: 'kg', cost: 110 },
        { name: 'Tomatoes', quantity: 0.15, unit: 'kg', cost: 18 },
        { name: 'Butter', quantity: 0.03, unit: 'kg', cost: 25 },
      ],
    },

    // Breakfast Items
    {
      name: 'Aloo Paratha with Curd',
      category: 'BREAKFAST',
      description: 'Flaky whole-wheat flatbreads stuffed with spiced mashed potatoes, served with fresh curd.',
      tags: ['Bread', 'Potato', 'Vegetarian', 'Homestyle'],
      price: 120, prepTime: 25, calories: 450, spiciness: 'Mild', isVegetarian: true,
      ingredients: [
        { name: 'Wheat Flour', quantity: 0.2, unit: 'kg', cost: 16 },
        { name: 'Potatoes', quantity: 0.15, unit: 'kg', cost: 12 },
        { name: 'Yogurt', quantity: 0.1, unit: 'liters', cost: 20 },
      ],
    },
    {
      name: 'Egg Bhurji with Ruti',
      category: 'BREAKFAST',
      description: 'Spiced scrambled eggs with onions, tomatoes, and green chilies paired with 3 soft handmade rutis.',
      tags: ['Egg', 'Bread', 'Protein', 'Quick'],
      price: 150, prepTime: 20, calories: 380, spiciness: 'Medium', isVegetarian: false,
      ingredients: [
        { name: 'Eggs', quantity: 2, unit: 'pcs', cost: 28 },
        { name: 'Wheat Flour', quantity: 0.15, unit: 'kg', cost: 12 },
        { name: 'Onions', quantity: 0.05, unit: 'kg', cost: 5 },
      ],
    },
    {
      name: 'Puri with Aloo Bhaji',
      category: 'BREAKFAST',
      description: 'Golden puffed puris served with homestyle spiced potato bhaji — a classic weekend breakfast.',
      tags: ['Bread', 'Potato', 'Vegetarian', 'Fried'],
      price: 130, prepTime: 30, calories: 520, spiciness: 'Mild', isVegetarian: true,
      ingredients: [
        { name: 'Wheat Flour', quantity: 0.2, unit: 'kg', cost: 16 },
        { name: 'Potatoes', quantity: 0.2, unit: 'kg', cost: 16 },
        { name: 'Cooking Oil', quantity: 0.05, unit: 'liters', cost: 10 },
      ],
    },

    // Side Dishes
    {
      name: 'Dal Tadka',
      category: 'SIDE_DISH',
      description: 'Creamy yellow lentils tempered with roasted garlic, cumin seeds, and dried red chilies.',
      tags: ['Dal', 'Lentils', 'Vegetarian', 'Healthy'],
      price: 100, prepTime: 20, calories: 200, spiciness: 'Mild', isVegetarian: true,
      ingredients: [
        { name: 'Moong Dal', quantity: 0.12, unit: 'kg', cost: 20 },
        { name: 'Ghee', quantity: 0.015, unit: 'kg', cost: 18 },
        { name: 'Garlic', quantity: 0.02, unit: 'kg', cost: 5 },
      ],
    },
    {
      name: 'Mixed Vegetable Bhaji',
      category: 'SIDE_DISH',
      description: 'Lightly stir-fried seasonal vegetables with turmeric, cumin, and fresh coriander.',
      tags: ['Vegetarian', 'Vegetables', 'Healthy', 'Light'],
      price: 80, prepTime: 25, calories: 150, spiciness: 'Mild', isVegetarian: true,
      ingredients: [
        { name: 'Mixed Vegetables', quantity: 0.25, unit: 'kg', cost: 30 },
        { name: 'Cooking Oil', quantity: 0.02, unit: 'liters', cost: 4 },
      ],
    },
    {
      name: 'Begun Bhaji',
      category: 'SIDE_DISH',
      description: 'Crispy pan-fried eggplant slices marinated in turmeric, chili powder, and mustard oil.',
      tags: ['Vegetarian', 'Eggplant', 'Fried', 'Traditional'],
      price: 70, prepTime: 20, calories: 120, spiciness: 'Medium', isVegetarian: true,
      ingredients: [
        { name: 'Eggplant', quantity: 0.25, unit: 'kg', cost: 22 },
        { name: 'Mustard Oil', quantity: 0.03, unit: 'liters', cost: 12 },
      ],
    },
    {
      name: 'Raita',
      category: 'SIDE_DISH',
      description: 'Cool whipped yogurt mixed with grated cucumber, roasted cumin, and fresh mint.',
      tags: ['Yogurt', 'Vegetarian', 'Cooling', 'Light'],
      price: 50, prepTime: 10, calories: 80, spiciness: 'None', isVegetarian: true,
      ingredients: [
        { name: 'Yogurt', quantity: 0.15, unit: 'liters', cost: 25 },
        { name: 'Cucumber', quantity: 0.08, unit: 'kg', cost: 6 },
      ],
    },

    // Desserts
    {
      name: 'Payesh',
      category: 'DESSERT',
      description: 'Traditional Bengali rice pudding slow-simmered in thickened milk with cardamom, raisins, and nuts.',
      tags: ['Sweet', 'Rice', 'Milk', 'Traditional'],
      price: 150, prepTime: 60, calories: 350, spiciness: 'None', isVegetarian: true,
      ingredients: [
        { name: 'Milk', quantity: 0.5, unit: 'liters', cost: 45 },
        { name: 'Chinigura Rice', quantity: 0.05, unit: 'kg', cost: 8 },
        { name: 'Sugar', quantity: 0.08, unit: 'kg', cost: 10 },
      ],
    },
    {
      name: 'Mishti Doi',
      category: 'DESSERT',
      description: 'Authentic caramelized sweet yogurt set in earthen pots for a rich, creamy texture.',
      tags: ['Sweet', 'Yogurt', 'Traditional', 'Bengali'],
      price: 120, prepTime: 30, calories: 280, spiciness: 'None', isVegetarian: true,
      ingredients: [
        { name: 'Milk', quantity: 0.4, unit: 'liters', cost: 36 },
        { name: 'Sugar', quantity: 0.08, unit: 'kg', cost: 10 },
      ],
    },
    {
      name: 'Rosogolla',
      category: 'DESSERT',
      description: 'Soft, spongy cottage-cheese dumplings poached in light, fragrant sugar syrup.',
      tags: ['Sweet', 'Syrup', 'Traditional', 'Bengali'],
      price: 100, prepTime: 40, calories: 250, spiciness: 'None', isVegetarian: true,
      ingredients: [
        { name: 'Milk', quantity: 0.5, unit: 'liters', cost: 45 },
        { name: 'Sugar', quantity: 0.15, unit: 'kg', cost: 18 },
      ],
    },
    {
      name: 'Gulab Jamun',
      category: 'DESSERT',
      description: 'Warm, melt-in-the-mouth milk-solid dumplings soaked in cardamom-rose syrup.',
      tags: ['Sweet', 'Fried', 'Syrup', 'Festive'],
      price: 130, prepTime: 45, calories: 300, spiciness: 'None', isVegetarian: true,
      ingredients: [
        { name: 'Milk Powder', quantity: 0.1, unit: 'kg', cost: 45 },
        { name: 'Sugar', quantity: 0.15, unit: 'kg', cost: 18 },
        { name: 'Ghee', quantity: 0.03, unit: 'kg', cost: 35 },
      ],
    },
  ]

  const allDishes: any[] = []

  for (const kitchen of kitchens) {
    const seller = sellers.find(s => s.id === kitchen.sellerId)!
    const chefIngredientsMap = new Map<string, { unit: string; unitCost: number }>()

    // Each kitchen gets 12 distinct dishes
    const kitchenDishes = pickRandom(dishTemplates, 12)

    for (const dishTemplate of kitchenDishes) {
      const dish = await prisma.menu_items.create({
        data: {
          chef_id: seller.id,
          name: dishTemplate.name,
          description: dishTemplate.description,
          category: dishTemplate.category as any,
          tags: dishTemplate.tags,
          price: generatePrice(dishTemplate.price - 25, dishTemplate.price + 25),
          prepTime: dishTemplate.prepTime,
          calories: dishTemplate.calories,
          spiciness: dishTemplate.spiciness,
          isVegetarian: dishTemplate.isVegetarian,
          isAvailable: Math.random() > 0.1, // 90% available
          rating: randomRating(3.8, 5.0),
          reviewCount: Math.floor(Math.random() * 15) + 5,
          updatedAt: new Date(),
          menu_item_images: {
            create: [
              {
                imageUrl: getDishImage(dishTemplate.name),
                order: 0,
              },
            ],
          },
          ingredients: {
            create: dishTemplate.ingredients,
          },
        },
      })
      allDishes.push(dish)

      for (const ing of dishTemplate.ingredients) {
        if (!chefIngredientsMap.has(ing.name)) {
          chefIngredientsMap.set(ing.name, {
            unit: ing.unit,
            unitCost: Math.round(ing.cost / (ing.quantity || 1)),
          })
        }
      }
    }

    // Seed realistic inventory items for this chef based on their actual recipe ingredients
    for (const [ingName, meta] of chefIngredientsMap.entries()) {
      const reorderLevel = meta.unit === 'pcs' ? 10 : 2
      const currentStock =
        meta.unit === 'pcs'
          ? Math.floor(Math.random() * 30) + 5
          : Math.round((Math.random() * 8 + 1) * 10) / 10

      await prisma.inventory_items.create({
        data: {
          chef_id: seller.id,
          name: ingName,
          unit: meta.unit,
          currentStock,
          demandFromOrders: 0,
          forecastDemand: 0,
          reorderLevel,
          unitCost: meta.unitCost,
        },
      })
    }

    console.log(`✅ Created ${kitchenDishes.length} dishes & ${chefIngredientsMap.size} inventory items for ${kitchen.name}`)
  }

  // ==================== STEP 3: Create Subscription Plans ====================
  console.log('\n📦 Creating subscription plans...')

  const planTemplates = [
    {
      name: 'Daily Lunch Plan',
      mealsPerDay: 1,
      servingsPerMeal: 1,
      price: 4500,
      description: 'Get a delicious lunch delivered every day. Perfect for working professionals.',
    },
    {
      name: 'Full Day Meal Plan',
      mealsPerDay: 3,
      servingsPerMeal: 1,
      price: 9500,
      description: 'Breakfast, lunch, and dinner covered. Complete nutrition for the whole day.',
    },
    {
      name: 'Family Dinner Plan',
      mealsPerDay: 1,
      servingsPerMeal: 4,
      price: 12000,
      description: 'Dinner for a family of 4. No more cooking stress after a long day.',
    },
  ]

  const allPlans: any[] = []

  for (const kitchen of kitchens) {
    // Each kitchen gets 2-3 plans
    const numPlans = 2 + Math.floor(Math.random() * 2)
    const kitchenPlans = pickRandom(planTemplates, numPlans)
    
    for (const planTemplate of kitchenPlans) {
      // Get some dishes from this kitchen for the weekly schedule
      const kitchenDishes = allDishes.filter(d => {
        const seller = sellers.find(s => s.id === kitchen.sellerId)
        return d.chef_id === seller?.id
      })
      
      const weeklySchedule = createWeeklySchedule(kitchenDishes, planTemplate.mealsPerDay)
      
      const plan = await prisma.subscription_plans.create({
        data: {
          kitchen_id: kitchen.id,
          name: planTemplate.name,
          description: planTemplate.description,
          price: generatePrice(planTemplate.price - 50, planTemplate.price + 50),
          meals_per_day: planTemplate.mealsPerDay,
          servings_per_meal: planTemplate.servingsPerMeal,
          is_active: true,
          subscriber_count: Math.floor(Math.random() * 20),
          monthly_revenue: generatePrice(5000, 10000),
          rating: randomRating(4.0, 5.0),
          calories: 600 * planTemplate.mealsPerDay,
          protein: '30g',
          carbs: '80g',
          fats: '20g',
          chef_quote: 'Made with love and fresh ingredients daily!',
          cover_image: getPlanCoverImage(),
          weekly_schedule: weeklySchedule,
        },
      })
      allPlans.push(plan)
    }
    
    console.log(`✅ Created subscription plans for ${kitchen.name}`)
  }

  // ==================== STEP 4: Create 25 Customers ====================
  console.log('\n👥 Creating 25 customers...')

  const firstNames = ['Rahim', 'Karim', 'Jamal', 'Farhan', 'Imran', 'Sadiq', 'Tanvir', 'Rashid', 'Habib', 'Nasir', 'Ayesha', 'Fatima', 'Zara', 'Nadia', 'Samira', 'Lubna', 'Sadia', 'Rabia', 'Amina', 'Mariam', 'Tasnim', 'Farah', 'Sabrina', 'Riya', 'Priya']
  const lastNames = ['Rahman', 'Ahmed', 'Khan', 'Islam', 'Hossain', 'Ali', 'Begum', 'Akter', 'Uddin', 'Chowdhury']
  
  const customers: any[] = []

  for (let i = 0; i < 25; i++) {
    const firstName = firstNames[i]
    const lastName = lastNames[i % lastNames.length]
    const fullName = `${firstName} ${lastName}`
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@customer.com`
    
    const customerZone = ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mohammadpur'][i % 5]
    const coords = generateDhakaCoordinates(customerZone)

    const customer = await prisma.user.create({
      data: {
        id: `customer_${Math.random().toString(36).substring(7)}`,
        name: fullName,
        email: email,
        password: hashedPassword,
        role: 'BUYER',
        emailVerified: true,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=random`,
        addresses: {
          create: {
            label: 'Home',
            address: `House ${10 + i}, Road ${5 + (i % 10)}, ${customerZone}, Dhaka`,
            zone: customerZone,
            latitude: coords.latitude,
            longitude: coords.longitude,
            isDefault: true,
          },
        },
      },
    })
    customers.push(customer)
  }
  
  console.log(`✅ Created 25 customers`)

  // ==================== STEP 5: Create Orders ====================
  console.log('\n🛒 Creating orders...')

  const orderStatuses = ['COMPLETED', 'COMPLETED', 'COMPLETED', 'DELIVERING', 'PREPARING', 'CONFIRMED']
  let totalOrders = 0

  // Each customer makes 2-5 orders
  for (const customer of customers) {
    const numOrders = 2 + Math.floor(Math.random() * 4) // 2-5 orders
    
    for (let i = 0; i < numOrders; i++) {
      // Pick a random kitchen
      const kitchen = kitchens[Math.floor(Math.random() * kitchens.length)]
      
      // Get dishes from this kitchen
      const kitchenSeller = sellers.find(s => s.id === kitchen.sellerId)
      const kitchenDishes = allDishes.filter(d => d.chef_id === kitchenSeller?.id)
      
      // Order 1-4 dishes
      const numDishes = 1 + Math.floor(Math.random() * 4)
      const orderedDishes = pickRandom(kitchenDishes, numDishes)
      
      const orderItems = orderedDishes.map(dish => ({
        menuItemId: dish.id,
        quantity: 1 + Math.floor(Math.random() * 3), // 1-3 quantity
        price: dish.price,
      }))
      
      const total = roundPriceToEndDigits(orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0))
      
      // Order created 1-30 days ago
      const daysAgo = Math.floor(Math.random() * 30) + 1
      const orderDate = new Date()
      orderDate.setDate(orderDate.getDate() - daysAgo)
      
      // Delivery date is 1-2 days after order for completed, or future for pending
      const deliveryDate = new Date(orderDate)
      deliveryDate.setDate(deliveryDate.getDate() + (Math.random() > 0.5 ? 1 : 2))
      
      const mealSlots = ['BREAKFAST', 'LUNCH', 'DINNER']
      const deliveryTimeSlot = mealSlots[Math.floor(Math.random() * mealSlots.length)]
      
      const status = orderStatuses[Math.floor(Math.random() * orderStatuses.length)]
      
      const order = await prisma.order.create({
        data: {
          userId: customer.id,
          kitchenId: kitchen.id,
          total: total,
          status: status as any,
          delivery_date: deliveryDate,
          delivery_time_slot: deliveryTimeSlot as any,
          notes: Math.random() > 0.7 ? 'Please deliver before 2 PM' : null,
          createdAt: orderDate,
          updatedAt: orderDate,
          items: {
            create: orderItems,
          },
        },
      })
      
      totalOrders++
      
      // If order is completed, create reviews for each dish (80% chance)
      if (status === 'COMPLETED' && Math.random() > 0.2) {
        for (const item of orderItems) {
          const reviewTexts = [
            'Absolutely delicious! Will order again.',
            'Great taste and portion size. Highly recommend!',
            'Good food, but could use a bit more spice.',
            'Excellent quality and packaging. Very satisfied.',
            'Amazing flavors! Just like homemade.',
            'Pretty good, but delivery was a bit slow.',
            'Fantastic meal! Worth every taka.',
            'Nice food, fresh ingredients used.',
            'Loved it! The chef really knows their craft.',
            'Good value for money. Will be a regular customer.',
            'Delicious and authentic taste.',
            'Very tasty! Perfectly cooked.',
            'Great experience overall. Food was hot and fresh.',
            'Enjoyed every bite! Highly recommended.',
            'Good food but portion could be bigger.',
          ]
          
          try {
            await prisma.review.create({
              data: {
                userId: customer.id,
                menuItemId: item.menuItemId,
                orderId: order.id,
                rating: 3 + Math.floor(Math.random() * 3), // 3-5 stars
                comment: reviewTexts[Math.floor(Math.random() * reviewTexts.length)],
                createdAt: new Date(orderDate.getTime() + 24 * 60 * 60 * 1000), // 1 day after order
              },
            })
          } catch (e) {
            // Skip if review already exists
          }
        }
      }
    }
  }
  
  console.log(`✅ Created ${totalOrders} orders with reviews`)

  // ==================== STEP 6: Ensure at least 10 reviews per dish ====================
  console.log('\n⭐ Ensuring minimum 10 reviews per dish...')
  
  const reviewTexts = [
    'Absolutely delicious! Will order again.',
    'Great taste and portion size. Highly recommend!',
    'Good food, but could use a bit more spice.',
    'Excellent quality and packaging. Very satisfied.',
    'Amazing flavors! Just like homemade.',
    'Pretty good, but delivery was a bit slow.',
    'Fantastic meal! Worth every taka.',
    'Nice food, fresh ingredients used.',
    'Loved it! The chef really knows their craft.',
    'Good value for money. Will be a regular customer.',
    'Delicious and authentic taste.',
    'Very tasty! Perfectly cooked.',
    'Great experience overall. Food was hot and fresh.',
    'Enjoyed every bite! Highly recommended.',
    'Good food but portion could be bigger.',
    'Perfectly spiced, just the way I like it.',
    'Can\'t wait to order again!',
    'Reminded me of home-cooked meals.',
    'Best meal I\'ve had this month.',
    'Quality is unmatched in this price range.',
  ]
  
  let reviewsAdded = 0
  
  for (const dish of allDishes) {
    // Count existing reviews
    const existingReviews = await prisma.review.count({
      where: { menuItemId: dish.id }
    })
    
    if (existingReviews < 10) {
      // Need to add more reviews
      const reviewsNeeded = 10 - existingReviews
      
      for (let i = 0; i < reviewsNeeded; i++) {
        const randomCustomer = customers[Math.floor(Math.random() * customers.length)]
        const randomOrder = await prisma.order.findFirst({
          where: {
            userId: randomCustomer.id,
            status: 'COMPLETED',
          },
        })
        
        if (randomOrder) {
          try {
            await prisma.review.create({
              data: {
                userId: randomCustomer.id,
                menuItemId: dish.id,
                orderId: randomOrder.id,
                rating: 3 + Math.floor(Math.random() * 3), // 3-5 stars
                comment: reviewTexts[Math.floor(Math.random() * reviewTexts.length)],
                createdAt: new Date(randomOrder.createdAt.getTime() + Math.floor(Math.random() * 7) * 24 * 60 * 60 * 1000),
              },
            })
            reviewsAdded++
          } catch (e) {
            // Skip if review already exists
          }
        }
      }
    }
  }
  
  console.log(`✅ Added ${reviewsAdded} additional reviews`)

  // ==================== STEP 7: Create Subscriptions ====================
  console.log('\n📅 Creating user subscriptions...')

  let totalSubscriptions = 0
  
  // 15 customers subscribe to plans
  const subscribingCustomers = pickRandom(customers, 15)
  
  for (const customer of subscribingCustomers) {
    // Each subscribing customer gets 1-2 subscriptions
    const numSubscriptions = 1 + Math.floor(Math.random() * 2)
    
    for (let i = 0; i < numSubscriptions; i++) {
      const plan = allPlans[Math.floor(Math.random() * allPlans.length)]
      const kitchen = kitchens.find(k => k.id === plan.kitchen_id)!
      
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - Math.floor(Math.random() * 20)) // Started 0-20 days ago
      
      const endDate = new Date(startDate)
      endDate.setMonth(endDate.getMonth() + 1) // 1 month subscription
      
      const statuses = ['ACTIVE', 'ACTIVE', 'ACTIVE', 'PENDING', 'PAUSED']
      const status = statuses[Math.floor(Math.random() * statuses.length)]
      
      await prisma.user_subscriptions.create({
        data: {
          userId: customer.id,
          planId: plan.id,
          kitchenId: kitchen.id,
          status: status as any,
          startDate: startDate,
          endDate: endDate,
          deliveryInstructions: Math.random() > 0.7 ? 'Please call before delivery' : null,
          useChefContainers: Math.random() > 0.3,
          monthlyPrice: plan.price,
          deliveryFee: 50,
          discount: Math.random() > 0.7 ? generatePrice(100, 500) : 0,
          totalAmount: plan.price + 50,
          confirmedAt: status === 'ACTIVE' ? startDate : null,
        },
      })
      
      totalSubscriptions++
    }
  }
  
  console.log(`✅ Created ${totalSubscriptions} subscriptions`)

  // ==================== Summary ====================
  console.log('\n' + '='.repeat(50))
  console.log('🎉 Seeding completed successfully!')
  console.log('='.repeat(50))
  console.log(`👨‍🍳 Sellers/Chefs: ${sellers.length}`)
  console.log(`🏪 Kitchens: ${kitchens.length}`)
  console.log(`🍽️  Dishes: ${allDishes.length}`)
  console.log(`📦 Subscription Plans: ${allPlans.length}`)
  console.log(`👥 Customers: ${customers.length}`)
  console.log(`🛒 Orders: ${totalOrders}`)
  console.log(`📅 Subscriptions: ${totalSubscriptions}`)
  console.log('='.repeat(50))
  console.log('\n📝 Login Credentials:')
  console.log(`   Password (all users): ${commonPassword}`)
  console.log('\n💡 Example emails:')
  console.log('   Chef: fatima.rahman@ghorerkhabar.com')
  console.log('   Customer: rahim.rahman0@customer.com')
  console.log('='.repeat(50) + '\n')
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

